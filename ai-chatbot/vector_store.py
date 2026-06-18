"""
vector_store.py — Steps 2 & 3: Embedding Creation & Vector Storage
===================================================================

Responsibilities
----------------
1. Initialise an embedding model (OpenAI or HuggingFace sentence-transformers).
2. Connect to a PostgreSQL database with the pgvector extension via
   LangChain's PGVector community integration.
3. Provide methods to:
   - reset_collection()  — drop and recreate the pgvector table
   - ingest()            — chunk, embed, and upsert documents
   - get_store()         — return the live PGVector instance for querying
   - get_retriever()     — return a LangChain Retriever for use in chains
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING

from langchain_community.vectorstores import PGVector
from langchain_core.documents import Document
from langchain_core.embeddings import Embeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter
from tenacity import retry, stop_after_attempt, wait_exponential

from config import Settings, get_settings

if TYPE_CHECKING:
    from langchain_core.vectorstores import VectorStoreRetriever

log = logging.getLogger("vector_store")


# ─────────────────────────────────────────────────────────────────────────────
# Embedding factory
# ─────────────────────────────────────────────────────────────────────────────

def build_embeddings(settings: Settings | None = None) -> Embeddings:
    """
    Return an embeddings model based on the configured provider.

    - "openai"      → langchain_openai.OpenAIEmbeddings  (requires OPENAI_API_KEY)
    - "huggingface" → langchain_community.HuggingFaceEmbeddings  (runs locally, free)
    """
    cfg = settings or get_settings()

    if cfg.embedding_provider == "openai":
        from langchain_openai import OpenAIEmbeddings  # noqa: PLC0415

        log.info("Using OpenAI embeddings: %s", cfg.openai_embedding_model)
        return OpenAIEmbeddings(
            model=cfg.openai_embedding_model,
            openai_api_key=cfg.openai_api_key,
        )

    # HuggingFace local embeddings — no API key required
    from langchain_community.embeddings import HuggingFaceEmbeddings  # noqa: PLC0415

    log.info("Using HuggingFace embeddings: %s", cfg.hf_embedding_model)
    return HuggingFaceEmbeddings(
        model_name=cfg.hf_embedding_model,
        model_kwargs={"device": "cpu"},
        encode_kwargs={"normalize_embeddings": True},
    )


# ─────────────────────────────────────────────────────────────────────────────
# VectorStoreManager
# ─────────────────────────────────────────────────────────────────────────────

class VectorStoreManager:
    """
    Thin façade around LangChain's PGVector integration.

    Typical usage
    -------------
    mgr = VectorStoreManager()
    mgr.reset_collection()                    # drop + recreate pgvector table
    chunks_stored = mgr.ingest(documents)     # embed + upsert
    retriever = mgr.get_retriever(k=3)        # use in a RAG chain
    """

    def __init__(self, settings: Settings | None = None) -> None:
        self.settings   = settings or get_settings()
        self.embeddings = build_embeddings(self.settings)
        self._store: PGVector | None = None

    # ── Internal helpers ──────────────────────────────────────────────────────

    def _make_store(self, *, pre_delete_collection: bool = False) -> PGVector:
        """
        Construct and return a PGVector instance.

        Parameters
        ----------
        pre_delete_collection:
            If True, the existing pgvector table is dropped and recreated.
            Use this only during ingestion resets.
        """
        return PGVector(
            connection_string="postgresql://postgres:Kajal2026%21@localhost:5432/travel-superapp",
            embedding_function=self.embeddings, # এখানে আগের কোডে যেভাবে ছিল (সম্ভবত আন্ডারস্কোর ছাড়া)
            collection_name=self.settings.vector_collection_name,
            pre_delete_collection=pre_delete_collection,
        ) 



    def _get_text_splitter(self) -> RecursiveCharacterTextSplitter:
        return RecursiveCharacterTextSplitter(
            chunk_size=self.settings.chunk_size,
            chunk_overlap=self.settings.chunk_overlap,
            # Split order: paragraphs → lines → sentences → words → chars
            separators=["\n\n", "\n", ". ", "! ", "? ", ", ", " ", ""],
            length_function=len,
            is_separator_regex=False,
        )

    # ── Public API ────────────────────────────────────────────────────────────

    def reset_collection(self) -> None:
        """
        Drop the existing pgvector collection and recreate it empty.

        WARNING: This permanently deletes all stored embeddings.
        """
        log.warning(
            "Resetting pgvector collection '%s' — all existing embeddings will be deleted.",
            self.settings.vector_collection_name,
        )
        self._store = self._make_store(pre_delete_collection=True)
        log.info("Collection reset complete.")

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=2, max=10),
        reraise=True,
    )
    def ingest(self, documents: list[Document]) -> int:
        """
        Chunk raw documents, embed them, and upsert into pgvector.

        Parameters
        ----------
        documents:
            LangChain Document objects produced by ingest.py loaders.

        Returns
        -------
        int
            Number of chunks persisted (always ≥ len(documents)).
        """
        if not documents:
            log.warning("ingest() called with empty document list — nothing to store.")
            return 0

        splitter = self._get_text_splitter()
        chunks   = splitter.split_documents(documents)

        log.info(
            "Split %d documents → %d chunks (size=%d, overlap=%d).",
            len(documents),
            len(chunks),
            self.settings.chunk_size,
            self.settings.chunk_overlap,
        )

        # PGVector.from_documents creates the table if it doesn't exist and
        # adds all vectors in one transaction.
        store = PGVector.from_documents(
            documents=chunks,
            embedding=self.embeddings,
            connection_string=self.settings.pg_connection_string,
            collection_name=self.settings.vector_collection_name,
            use_jsonb=True,
            pre_delete_collection=False,   # do NOT drop — reset_collection handles that
        )
        self._store = store
        log.info("✓ %d chunks embedded and stored in pgvector.", len(chunks))
        return len(chunks)

    def get_store(self) -> PGVector:
        """
        Return the live PGVector store (lazy-initialised).

        Use this for direct similarity searches or metadata-filtered queries.
        """
        if self._store is None:
            self._store = self._make_store()
        return self._store

    def get_retriever(
        self,
        k: int | None = None,
        search_type: str = "similarity",
        score_threshold: float | None = None,
    ) -> "VectorStoreRetriever":
        """
        Return a LangChain Retriever ready for use in an LCEL chain.

        Parameters
        ----------
        k:
            Number of documents to retrieve (defaults to settings.retriever_top_k).
        search_type:
            "similarity"        — cosine / L2 nearest-neighbour  (default)
            "mmr"               — Maximum Marginal Relevance (diversity-optimised)
            "similarity_score_threshold" — only return docs above score_threshold
        score_threshold:
            Minimum cosine similarity score (0–1).  Only relevant when
            search_type="similarity_score_threshold".
        """
        top_k = k or self.settings.retriever_top_k
        store = self.get_store()

        search_kwargs: dict = {"k": top_k}
        if score_threshold is not None:
            search_kwargs["score_threshold"] = score_threshold

        return store.as_retriever(
            search_type=search_type,
            search_kwargs=search_kwargs,
        )

    def similarity_search(
        self,
        query: str,
        k: int | None = None,
    ) -> list[Document]:
        """
        Execute a raw similarity search and return Document objects.

        Useful for debugging retrieval quality without going through the full
        RAG chain.
        """
        top_k = k or self.settings.retriever_top_k
        return self.get_store().similarity_search(query, k=top_k)

    def similarity_search_with_scores(
        self,
        query: str,
        k: int | None = None,
    ) -> list[tuple[Document, float]]:
        """Same as similarity_search but returns (Document, score) tuples."""
        top_k = k or self.settings.retriever_top_k
        return self.get_store().similarity_search_with_relevance_scores(query, k=top_k)

    def filter_search(
        self,
        query: str,
        filter: dict,  # noqa: A002
        k: int | None = None,
    ) -> list[Document]:
        """
        Metadata-filtered similarity search.

        Example
        -------
        # Only retrieve hotel documents
        results = mgr.filter_search("pool villa", filter={"source": "hotel"}, k=3)
        """
        top_k = k or self.settings.retriever_top_k
        return self.get_store().similarity_search(
            query,
            k=top_k,
            filter=filter,
        )


# ─────────────────────────────────────────────────────────────────────────────
# Module-level singleton (shared across the FastAPI process lifetime)
# ─────────────────────────────────────────────────────────────────────────────

_manager: VectorStoreManager | None = None


def get_vector_store_manager() -> VectorStoreManager:
    """Return the global VectorStoreManager singleton."""
    global _manager  # noqa: PLW0603
    if _manager is None:
        _manager = VectorStoreManager()
    return _manager
