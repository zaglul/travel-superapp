"""
main.py — Step 7: FastAPI Application
======================================

Exposes the Travel SuperApp AI Chatbot as a production-grade REST API.

Endpoints
---------
GET  /                      — service info & health
GET  /health                — simple liveness probe
POST /api/v1/chat           — single-turn RAG chat (main endpoint)
POST /api/v1/chat/history   — multi-turn RAG chat with conversation history
GET  /api/v1/chat/stream    — SSE streaming response
POST /api/v1/ingest         — trigger knowledge base re-ingestion
GET  /api/v1/debug/retrieve — inspect retrieval scores (dev only)

Run
---
    uvicorn main:app --host 0.0.0.0 --port 8001 --reload
"""

from __future__ import annotations

import logging
import uuid
from contextlib import asynccontextmanager
from typing import Any, AsyncIterator

from fastapi import BackgroundTasks, Depends, FastAPI, HTTPException, Query, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field, field_validator

from config import Settings, get_settings
from ingest import load_all_documents
from rag_chain import RAGChain, get_rag_chain
from vector_store import VectorStoreManager, get_vector_store_manager

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
    datefmt="%H:%M:%S",
)
log = logging.getLogger("main")


# ─────────────────────────────────────────────────────────────────────────────
# Lifespan — warm-up on startup
# ─────────────────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """
    On startup: initialise the singleton VectorStoreManager and RAGChain so
    the first real request does not pay the cold-start penalty.
    """
    settings = get_settings()
    log.info("=== %s v%s starting ===", settings.app_name, settings.app_version)
    log.info("LLM provider:      %s", settings.llm_provider)
    log.info("Embedding model:   %s", settings.hf_embedding_model if settings.embedding_provider == "huggingface" else settings.openai_embedding_model)
    log.info("pgvector DB:       %s@%s:%s/%s", settings.postgres_user, settings.postgres_host, settings.postgres_port, settings.postgres_db)

    try:
        # Touch the singletons so they initialise now, not on first request
        get_vector_store_manager()
        get_rag_chain()
        log.info("RAG chain initialised successfully.")
    except Exception as exc:
        log.warning("RAG chain warm-up skipped (pgvector may not be running yet): %s", exc)

    yield

    log.info("=== %s shutting down ===", settings.app_name)


# ─────────────────────────────────────────────────────────────────────────────
# App factory
# ─────────────────────────────────────────────────────────────────────────────

def create_app(settings: Settings | None = None) -> FastAPI:
    cfg = settings or get_settings()

    application = FastAPI(
        title=cfg.app_name,
        version=cfg.app_version,
        description=(
            "AI-powered travel assistant using LangChain RAG over pgvector. "
            "Retrieves real-time context from tours, hotels, and FAQs before "
            "generating LLM responses."
        ),
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origins + ["*"] if cfg.debug else cfg.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    return application


app = create_app()


# ─────────────────────────────────────────────────────────────────────────────
# Dependency injectors
# ─────────────────────────────────────────────────────────────────────────────

def dep_settings() -> Settings:
    return get_settings()


def dep_rag_chain() -> RAGChain:
    try:
        return get_rag_chain()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"RAG chain unavailable: {exc}",
        ) from exc


def dep_vector_mgr() -> VectorStoreManager:
    try:
        return get_vector_store_manager()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Vector store unavailable: {exc}",
        ) from exc


# ─────────────────────────────────────────────────────────────────────────────
# Request / Response schemas
# ─────────────────────────────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    message: str = Field(
        ...,
        min_length=1,
        max_length=2_000,
        description="The user's natural-language question or request.",
        examples=["What are the best tours to Japan under $4,000?"],
    )
    user_id: str | None = Field(
        default=None,
        description="Optional user ID for logging and personalisation.",
        examples=["u_alex_chen"],
    )
    session_id: str | None = Field(
        default=None,
        description="Optional session ID for grouping conversation turns.",
    )
    source_filter: str | None = Field(
        default=None,
        description="Restrict retrieval to a single source type: 'tour', 'hotel', or 'faq'.",
        examples=["hotel"],
    )
    top_k: int = Field(
        default=3,
        ge=1,
        le=10,
        description="Number of knowledge-base chunks to retrieve.",
    )

    @field_validator("source_filter")
    @classmethod
    def validate_source_filter(cls, v: str | None) -> str | None:
        if v is not None and v not in {"tour", "hotel", "faq"}:
            raise ValueError("source_filter must be 'tour', 'hotel', 'faq', or null.")
        return v


class SourceMeta(BaseModel):
    source:      str
    id:          str          = ""
    name:        str          = ""
    destination: str          = ""
    price:       float | None = None


class ChatResponse(BaseModel):
    request_id:  str                 = Field(description="Unique ID for this request (for tracing).")
    session_id:  str                 = Field(description="Session identifier.")
    user_id:     str | None
    question:    str
    answer:      str
    sources:     list[dict[str, Any]]
    llm_provider: str
    model:       str


class ConversationTurn(BaseModel):
    role:    str = Field(..., pattern="^(human|ai)$")
    content: str


class HistoryChatRequest(BaseModel):
    message:      str = Field(..., min_length=1, max_length=2_000)
    chat_history: list[ConversationTurn] = Field(default_factory=list, max_length=20)
    user_id:      str | None = None
    session_id:   str | None = None
    source_filter: str | None = None


class IngestRequest(BaseModel):
    confirm: bool = Field(
        ...,
        description="Must be True to confirm you want to wipe and re-ingest the knowledge base.",
    )


class IngestResponse(BaseModel):
    status:       str
    chunks_stored: int
    message:      str


class DebugRetrievalResponse(BaseModel):
    question: str
    results:  list[dict[str, Any]]


# ─────────────────────────────────────────────────────────────────────────────
# Utility
# ─────────────────────────────────────────────────────────────────────────────

def _new_session_id(session_id: str | None) -> str:
    return session_id or f"sess_{uuid.uuid4().hex[:8]}"


def _active_model(cfg: Settings) -> str:
    if cfg.llm_provider == "anthropic":
        return cfg.anthropic_model
    if cfg.llm_provider == "mock":
        return "mock"
    return cfg.openai_model


# ─────────────────────────────────────────────────────────────────────────────
# Routes
# ─────────────────────────────────────────────────────────────────────────────

# ── Health ─────────────────────────────────────────────────────────────────

@app.get("/", tags=["Health"], summary="Service info")
async def root(cfg: Settings = Depends(dep_settings)) -> JSONResponse:
    return JSONResponse(
        content={
            "service":       cfg.app_name,
            "version":       cfg.app_version,
            "status":        "running",
            "llm_provider":  cfg.llm_provider,
            "model":         _active_model(cfg),
            "embedding":     cfg.embedding_provider,
            "docs":          "/docs",
        }
    )


@app.get("/health", tags=["Health"], summary="Liveness probe")
async def health() -> JSONResponse:
    return JSONResponse(content={"status": "healthy"})


# ── POST /api/v1/chat ───────────────────────────────────────────────────────

@app.post(
    "/api/v1/chat",
    response_model=ChatResponse,
    tags=["Chat"],
    summary="Single-turn RAG chat",
    description=(
        "Accepts a user message, retrieves the top-K most semantically relevant "
        "documents from the pgvector knowledge base, injects them as context into "
        "the LLM prompt, and returns a structured JSON response with both the AI "
        "answer and the source metadata used to construct it."
    ),
    status_code=status.HTTP_200_OK,
)
async def chat(
    request:    ChatRequest,
    cfg:        Settings          = Depends(dep_settings),
    rag_chain:  RAGChain          = Depends(dep_rag_chain),
) -> ChatResponse:
    session_id = _new_session_id(request.session_id)
    request_id = f"req_{uuid.uuid4().hex[:12]}"

    log.info(
        "[%s] user=%s session=%s | query=%.80s…",
        request_id,
        request.user_id or "anon",
        session_id,
        request.message,
    )

    source_filter = {"source": request.source_filter} if request.source_filter else None

    try:
        # Steps 4, 5, 6 happen inside rag_chain.invoke()
        result = rag_chain.invoke(
            question=request.message,
            source_filter=source_filter,
        )
    except Exception as exc:
        log.exception("[%s] RAG pipeline error: %s", request_id, exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"RAG pipeline error: {exc}",
        ) from exc

    log.info(
        "[%s] answered in %d chars from %d sources.",
        request_id,
        len(result["answer"]),
        len(result["sources"]),
    )

    return ChatResponse(
        request_id=request_id,
        session_id=session_id,
        user_id=request.user_id,
        question=request.message,
        answer=result["answer"],
        sources=result["sources"],
        llm_provider=cfg.llm_provider,
        model=_active_model(cfg),
    )


# ── POST /api/v1/chat/history ───────────────────────────────────────────────

@app.post(
    "/api/v1/chat/history",
    response_model=ChatResponse,
    tags=["Chat"],
    summary="Multi-turn RAG chat with conversation history",
    status_code=status.HTTP_200_OK,
)
async def chat_with_history(
    request:   HistoryChatRequest,
    cfg:       Settings          = Depends(dep_settings),
    rag_chain: RAGChain          = Depends(dep_rag_chain),
) -> ChatResponse:
    session_id = _new_session_id(request.session_id)
    request_id = f"req_{uuid.uuid4().hex[:12]}"
    source_filter = {"source": request.source_filter} if request.source_filter else None

    history = [{"role": t.role, "content": t.content} for t in request.chat_history]

    try:
        result = rag_chain.invoke_with_history(
            question=request.message,
            chat_history=history,
            source_filter=source_filter,
        )
    except Exception as exc:
        log.exception("[%s] RAG history pipeline error: %s", request_id, exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"RAG pipeline error: {exc}",
        ) from exc

    return ChatResponse(
        request_id=request_id,
        session_id=session_id,
        user_id=request.user_id,
        question=request.message,
        answer=result["answer"],
        sources=result["sources"],
        llm_provider=cfg.llm_provider,
        model=_active_model(cfg),
    )


# ── GET /api/v1/chat/stream ─────────────────────────────────────────────────

@app.get(
    "/api/v1/chat/stream",
    tags=["Chat"],
    summary="Token-by-token streaming response (SSE)",
    description=(
        "Returns a Server-Sent Events stream. Each event is a raw text token. "
        "Connect with EventSource in the browser or stream with httpx/aiohttp."
    ),
)
async def chat_stream(
    q:          str      = Query(..., description="User question"),
    source:     str | None = Query(default=None, description="'tour', 'hotel', or 'faq'"),
    rag_chain:  RAGChain = Depends(dep_rag_chain),
) -> StreamingResponse:
    source_filter = {"source": source} if source else None

    def token_generator():
        try:
            for token in rag_chain.stream(question=q, source_filter=source_filter):
                # SSE format: "data: <payload>\n\n"
                yield f"data: {token}\n\n"
            yield "data: [DONE]\n\n"
        except Exception as exc:
            log.exception("Streaming error: %s", exc)
            yield f"data: [ERROR] {exc}\n\n"

    return StreamingResponse(
        token_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control":  "no-cache",
            "X-Accel-Buffering": "no",   # disable Nginx buffering for SSE
        },
    )


# ── POST /api/v1/ingest ─────────────────────────────────────────────────────

@app.post(
    "/api/v1/ingest",
    response_model=IngestResponse,
    tags=["Admin"],
    summary="Re-ingest the full knowledge base into pgvector",
    description=(
        "Drops the existing vector collection and re-embeds all tours, hotels, "
        "and FAQs. This is a destructive operation. Pass `confirm: true` in the "
        "request body. In production, protect this endpoint with an API key or "
        "restrict to internal network access."
    ),
    status_code=status.HTTP_202_ACCEPTED,
)
async def ingest(
    request:     IngestRequest,
    background:  BackgroundTasks,
    vector_mgr:  VectorStoreManager = Depends(dep_vector_mgr),
) -> IngestResponse:
    if not request.confirm:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Set `confirm: true` to proceed with ingestion.",
        )

    # Run the heavy embedding work in a background task so the HTTP response
    # returns immediately (202 Accepted), rather than timing out.
    chunks_holder: list[int] = []

    def _run_ingest() -> None:
        documents = load_all_documents()
        vector_mgr.reset_collection()
        n = vector_mgr.ingest(documents)
        chunks_holder.append(n)
        log.info("Background ingestion complete — %d chunks stored.", n)

    background.add_task(_run_ingest)

    return IngestResponse(
        status="accepted",
        chunks_stored=0,   # actual count logged in background task
        message=(
            "Ingestion started in the background. "
            "Check server logs for completion status."
        ),
    )


# ── GET /api/v1/debug/retrieve ──────────────────────────────────────────────

@app.get(
    "/api/v1/debug/retrieve",
    response_model=DebugRetrievalResponse,
    tags=["Debug"],
    summary="Inspect retrieval scores without calling the LLM (dev only)",
    description="Returns top-K retrieved documents with their cosine similarity scores.",
)
async def debug_retrieve(
    q:           str      = Query(..., description="Query string to test"),
    k:           int      = Query(default=5, ge=1, le=20),
    rag_chain:   RAGChain = Depends(dep_rag_chain),
    cfg:         Settings = Depends(dep_settings),
) -> DebugRetrievalResponse:
    if cfg.environment == "production":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Debug endpoints are disabled in production.",
        )

    results = rag_chain.debug_retrieval(question=q, k=k)
    return DebugRetrievalResponse(question=q, results=results)


# ─────────────────────────────────────────────────────────────────────────────
# Global exception handler
# ─────────────────────────────────────────────────────────────────────────────

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    log.exception("Unhandled exception on %s %s: %s", request.method, request.url, exc)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An unexpected error occurred. Please try again later."},
    )


# ─────────────────────────────────────────────────────────────────────────────
# Dev runner
# ─────────────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8001,
        reload=True,
        log_level="info",
    )
