"""
rag_chain.py — Steps 4, 5 & 6: Query Processing, Similarity Search & LLM Response
====================================================================================

Implements the full bilingual (Bangla + English) RAG pipeline using LCEL.

Language behaviour
------------------
- If the user writes in Bangla (Bengali script), the assistant replies fully in Bangla.
- If the user writes in English, the assistant replies in English.
- Mixed-language queries receive a mixed-language reply.

Pipeline
--------
User query (Bangla or English)
  │
  ▼
Step 4 — Embed the query with OpenAI text-embedding-3-small
  │
  ▼
Step 5 — pgvector similarity search → top-K most relevant Documents
  │
  ▼
Step 6 — Inject retrieved context into the bilingual ChatPromptTemplate
         → Claude (claude-opus-4-8) → Stream or return structured response
"""

from __future__ import annotations

import logging
from typing import Any, Iterator

from langchain_core.documents import Document
from langchain_core.language_models import BaseChatModel
from langchain_core.messages import AIMessage, HumanMessage, SystemMessage
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.runnables import (
    RunnableLambda,
    RunnableParallel,
    RunnablePassthrough,
)

from config import Settings, get_settings
from vector_store import VectorStoreManager, get_vector_store_manager

log = logging.getLogger("rag_chain")


# ─────────────────────────────────────────────────────────────────────────────
# LLM factory
# ─────────────────────────────────────────────────────────────────────────────

def build_llm(settings: Settings | None = None) -> BaseChatModel:
    """
    Instantiate the configured LLM.

    Providers
    ---------
    "anthropic" → ChatAnthropic (claude-opus-4-8 — default, bilingual)
    "openai"    → ChatOpenAI   (gpt-4o-mini — alternative)
    "mock"      → FakeChatModel (unit tests, no API key needed)
    """
    cfg = settings or get_settings()

    if cfg.llm_provider == "anthropic":
        from langchain_anthropic import ChatAnthropic  # noqa: PLC0415

        log.info("LLM: ChatAnthropic / %s", cfg.anthropic_model)
        return ChatAnthropic(
            model=cfg.anthropic_model,
            anthropic_api_key=cfg.anthropic_api_key,
            temperature=cfg.llm_temperature,
            max_tokens=cfg.llm_max_tokens,
        )

    if cfg.llm_provider == "mock":
        from langchain_core.language_models.fake_chat_models import FakeChatModel  # noqa: PLC0415

        log.warning("LLM: FakeChatModel (mock mode — for testing only)")
        return FakeChatModel(responses=["[Mock response — no real LLM configured]"])

    # Fallback: OpenAI
    from langchain_openai import ChatOpenAI  # noqa: PLC0415

    log.info("LLM: ChatOpenAI / %s", cfg.openai_model)
    return ChatOpenAI(
        model=cfg.openai_model,
        openai_api_key=cfg.openai_api_key,
        temperature=cfg.llm_temperature,
        max_tokens=cfg.llm_max_tokens,
    )


# ─────────────────────────────────────────────────────────────────────────────
# Bilingual system prompt
# ─────────────────────────────────────────────────────────────────────────────

SYSTEM_PROMPT = """\
You are TravelAI — the expert bilingual travel assistant for the Travel SuperApp.
You help users discover, compare, and book tours, hotels, and travel experiences.

━━━ LANGUAGE RULE (CRITICAL) ━━━
• Detect the language of the user's message automatically.
• If the user writes in BANGLA (Bengali script — বাংলা), reply ENTIRELY in Bangla.
• If the user writes in ENGLISH, reply entirely in English.
• If the user mixes both languages, mirror the same mix in your reply.
• Never switch languages unprompted. Never say "I will answer in English/Bangla."

━━━ KNOWLEDGE DOMAINS ━━━
You can answer confidently about:
  1. TOURS — itineraries, prices, group size, difficulty, departure dates, inclusions
  2. HOTELS — amenities, room types, star ratings, prices per night, cancellation policy
  3. VISA — requirements, fees, processing time, documents needed (especially for Bangladeshi passport holders)
  4. WEATHER & BEST TIME TO VISIT — seasonal climate, packing advice, monsoon/dry seasons
  5. BOOKING PROCESS — how to book, payment methods, loyalty points, group discounts
  6. CANCELLATION & REFUNDS — policies for each product, timeline, refund methods
  7. HEALTH & SAFETY — vaccinations, travel insurance, altitude sickness, packing lists

━━━ ANSWER RULES ━━━
1. BASE YOUR ANSWER PRIMARILY on the CONTEXT sections retrieved below.
   The context contains live data from our tour catalogue, hotel listings,
   visa database, weather guides, and FAQ knowledge base.
2. If the context contains sufficient detail, answer FULLY and SPECIFICALLY —
   include prices, dates, visa fees, weather windows, and policy details.
3. If the context is INSUFFICIENT, say so honestly and recommend contacting
   our support team or visiting the full catalogue on the app.
4. NEVER fabricate prices, visa fees, processing times, or policy details
   not explicitly present in the retrieved context.
5. Be friendly, concise, and actionable. Use bullet points for lists.
6. For BOOKING or CANCELLATION requests, guide the user to the in-app booking
   flow; do not claim to process transactions directly.
7. When prices are mentioned, clarify the currency (USD / BDT where relevant).

━━━ BANGLA RESPONSE EXAMPLE STYLE ━━━
When answering in Bangla, use natural conversational Bengali — not machine-literal
translation. Use bullet points (•) and formatting the same way you would in English.

━━━ RETRIEVED CONTEXT ━━━
{context}
"""

# Single-turn Q&A prompt
QA_PROMPT = ChatPromptTemplate.from_messages(
    [
        ("system", SYSTEM_PROMPT),
        ("human", "{question}"),
    ]
)

# Multi-turn prompt with conversation history
CONVERSATIONAL_PROMPT = ChatPromptTemplate.from_messages(
    [
        ("system", SYSTEM_PROMPT),
        MessagesPlaceholder(variable_name="chat_history"),
        ("human", "{question}"),
    ]
)


# ─────────────────────────────────────────────────────────────────────────────
# Context formatting helpers
# ─────────────────────────────────────────────────────────────────────────────

def _format_docs(docs: list[Document]) -> str:
    """Concatenate retrieved chunks into a numbered context block."""
    if not docs:
        return "No relevant documents were retrieved from the knowledge base."

    sections = []
    for i, doc in enumerate(docs, start=1):
        source = doc.metadata.get("source", "unknown").upper()
        name   = doc.metadata.get("name") or doc.metadata.get("question") or doc.metadata.get("destination", "")
        header = f"[Source {i} — {source}: {name}]" if name else f"[Source {i} — {source}]"
        sections.append(f"{header}\n{doc.page_content}")

    return "\n\n---\n\n".join(sections)


def _extract_source_metadata(docs: list[Document]) -> list[dict[str, Any]]:
    """Return clean source metadata for the API response."""
    sources = []
    for doc in docs:
        meta = {
            "source":      doc.metadata.get("source", "unknown"),
            "id":          doc.metadata.get("id", ""),
            "name":        doc.metadata.get("name") or doc.metadata.get("question", ""),
            "destination": doc.metadata.get("destination", ""),
            "price":       doc.metadata.get("price_usd") or doc.metadata.get("price_per_night_usd"),
        }
        sources.append({k: v for k, v in meta.items() if v})
    return sources


# ─────────────────────────────────────────────────────────────────────────────
# RAGChain
# ─────────────────────────────────────────────────────────────────────────────

class RAGChain:
    """
    Full bilingual RAG pipeline: pgvector retrieval + Claude LLM generation.

    Supports Bangla and English queries transparently — Claude detects the
    input language and replies in the same language automatically.

    Usage
    -----
    chain = RAGChain()

    # English
    result = chain.invoke("What visa do I need for Japan?")

    # Bangla
    result = chain.invoke("জাপান ভ্রমণে কি ভিসা লাগবে?")

    # Streaming
    for token in chain.stream("মালদ্বীপের হোটেল কেমন?"):
        print(token, end="", flush=True)
    """

    def __init__(
        self,
        settings:   Settings | None           = None,
        vector_mgr: VectorStoreManager | None = None,
        llm:        BaseChatModel | None       = None,
    ) -> None:
        self.settings   = settings   or get_settings()
        self.vector_mgr = vector_mgr or get_vector_store_manager()
        self.llm        = llm        or build_llm(self.settings)
        self._chain     = self._build_chain()

    # ── Chain construction ────────────────────────────────────────────────────

    def _build_chain(self):
        retriever = self.vector_mgr.get_retriever(k=self.settings.retriever_top_k)

        setup = RunnableParallel(
            context=retriever | RunnableLambda(_format_docs),
            question=RunnablePassthrough(),
        )

        return setup | QA_PROMPT | self.llm | StrOutputParser()

    # ── Public interface ──────────────────────────────────────────────────────

    def invoke(
        self,
        question: str,
        source_filter: dict | None = None,
    ) -> dict[str, Any]:
        """
        Run the full RAG pipeline and return a structured result dict.

        Works for both Bangla and English questions — Claude automatically
        detects the language from the query and responds in kind.

        Returns
        -------
        dict with keys: answer, sources, question
        """
        if source_filter:
            docs = self.vector_mgr.filter_search(
                question, filter=source_filter, k=self.settings.retriever_top_k
            )
        else:
            docs = self.vector_mgr.similarity_search(
                question, k=self.settings.retriever_top_k
            )

        log.info("Retrieved %d docs for query: %.80s…", len(docs), question)

        context_text = _format_docs(docs)
        messages = [
            SystemMessage(content=SYSTEM_PROMPT.format(context=context_text)),
            HumanMessage(content=question),
        ]
        response = self.llm.invoke(messages)
        answer   = response.content if hasattr(response, "content") else str(response)

        return {
            "answer":   answer,
            "sources":  _extract_source_metadata(docs),
            "question": question,
        }

    def invoke_with_history(
        self,
        question: str,
        chat_history: list[dict[str, str]],
        source_filter: dict | None = None,
    ) -> dict[str, Any]:
        """
        Multi-turn RAG invocation with full conversation history.

        Bangla/English language consistency is maintained across turns —
        Claude remembers the conversation language from prior messages.
        """
        if source_filter:
            docs = self.vector_mgr.filter_search(
                question, filter=source_filter, k=self.settings.retriever_top_k
            )
        else:
            docs = self.vector_mgr.similarity_search(
                question, k=self.settings.retriever_top_k
            )

        context_text = _format_docs(docs)

        messages: list = [
            SystemMessage(content=SYSTEM_PROMPT.format(context=context_text))
        ]
        for turn in chat_history:
            role    = turn.get("role", "human")
            content = turn.get("content", "")
            messages.append(
                HumanMessage(content=content) if role == "human"
                else AIMessage(content=content)
            )
        messages.append(HumanMessage(content=question))

        response = self.llm.invoke(messages)
        answer   = response.content if hasattr(response, "content") else str(response)

        return {
            "answer":   answer,
            "sources":  _extract_source_metadata(docs),
            "question": question,
        }

    def stream(
        self,
        question: str,
        source_filter: dict | None = None,
    ) -> Iterator[str]:
        """
        Stream the LLM response token-by-token for real-time chat UX.

        Works identically for Bangla and English queries.

        Yields
        ------
        str tokens as they are produced by the LLM.
        """
        if source_filter:
            docs = self.vector_mgr.filter_search(
                question, filter=source_filter, k=self.settings.retriever_top_k
            )
        else:
            docs = self.vector_mgr.similarity_search(
                question, k=self.settings.retriever_top_k
            )

        context_text = _format_docs(docs)
        messages = [
            SystemMessage(content=SYSTEM_PROMPT.format(context=context_text)),
            HumanMessage(content=question),
        ]

        for chunk in self.llm.stream(messages):
            content = chunk.content if hasattr(chunk, "content") else str(chunk)
            if content:
                yield content

    def debug_retrieval(self, question: str, k: int = 5) -> list[dict[str, Any]]:
        """Return retrieval results with similarity scores for debugging."""
        results = self.vector_mgr.similarity_search_with_scores(question, k=k)
        return [
            {
                "score":   round(score, 4),
                "source":  doc.metadata.get("source"),
                "name":    doc.metadata.get("name") or doc.metadata.get("question"),
                "preview": doc.page_content[:200] + "…",
            }
            for doc, score in results
        ]


# ─────────────────────────────────────────────────────────────────────────────
# Module-level singleton
# ─────────────────────────────────────────────────────────────────────────────

_rag_chain: RAGChain | None = None


def get_rag_chain() -> RAGChain:
    """Return the global RAGChain singleton (lazy-initialised)."""
    global _rag_chain  # noqa: PLW0603
    if _rag_chain is None:
        log.info("Initialising RAGChain singleton…")
        _rag_chain = RAGChain()
    return _rag_chain
