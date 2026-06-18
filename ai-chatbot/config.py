"""
config.py — Centralised settings for the Travel SuperApp AI Chatbot.

All values can be overridden via environment variables or a .env file.
Priority: env var > .env file > default value defined here.

Usage
-----
    from config import get_settings
    settings = get_settings()
    pg_connection_string: str = "postgresql://postgres:Kajal2026%%21@localhost:5432/travel-superapp"print(settings.pg_connection_string)
"""

from __future__ import annotations

from functools import lru_cache
from typing import Literal

from pydantic import Field, computed_field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # ── App identity ─────────────────────────────────────────────────────────
    app_name: str = "Travel SuperApp AI Chatbot"
    app_version: str = "3.0.0"
    debug: bool = False
    environment: Literal["development", "staging", "production"] = "development"

    # ── LLM provider ─────────────────────────────────────────────────────────
    # Default: anthropic (Claude). Set LLM_PROVIDER=openai to switch to GPT.
    llm_provider: Literal["openai", "anthropic", "mock"] = Field(
        default="anthropic",
        alias="LLM_PROVIDER",
    )

    # Anthropic / Claude — primary LLM
    anthropic_api_key: str = Field(default="", alias="ANTHROPIC_API_KEY")
    anthropic_model: str = Field(default="claude-opus-4-8", alias="ANTHROPIC_MODEL")

    # OpenAI — alternative LLM + primary embedding provider
    openai_api_key: str = Field(default="", alias="OPENAI_API_KEY")
    openai_model: str = Field(default="gpt-4o-mini", alias="OPENAI_MODEL")

    # Shared LLM hyper-params
    llm_temperature: float = 0.3
    llm_max_tokens: int = 2048

    # ── Embeddings ────────────────────────────────────────────────────────────
    # "openai"      → text-embedding-3-small (requires OPENAI_API_KEY)
    # "huggingface" → all-MiniLM-L6-v2 (free, local, no key needed)
    embedding_provider: Literal["openai", "huggingface"] = Field(
        default="openai",
        alias="EMBEDDING_PROVIDER",
    )
    openai_embedding_model: str = "text-embedding-3-small"
    hf_embedding_model: str = "sentence-transformers/all-MiniLM-L6-v2"

    # ── PostgreSQL / pgvector ─────────────────────────────────────────────────
    postgres_host: str = Field(default="localhost",       alias="POSTGRES_HOST")
    postgres_port: int = Field(default=5432,              alias="POSTGRES_PORT")
    postgres_db: str   = Field(default="travel_superapp", alias="POSTGRES_DB")
    postgres_user: str = Field(default="travel_user",    alias="POSTGRES_USER")
    postgres_password: str = Field(default="travel_secret", alias="POSTGRES_PASSWORD")

    # ── RAG parameters ────────────────────────────────────────────────────────
    vector_collection_name: str = "travel_knowledge"
    retriever_top_k: int = 5
    chunk_size: int = 1_000
    chunk_overlap: int = 150

    # ── CORS ──────────────────────────────────────────────────────────────────
    cors_origins: list[str] = ["http://localhost:3000", "http://localhost:8000"]

    # ── Pydantic config ───────────────────────────────────────────────────────
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        populate_by_name=True,
        extra="ignore",
    )

    # ── Computed properties ───────────────────────────────────────────────────
    @computed_field  # type: ignore[misc]
    @property
    def pg_connection_string(self) -> str:
        return (
            f"postgresql+psycopg2://{self.postgres_user}:{self.postgres_password}"
            f"@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
        )

    @computed_field  # type: ignore[misc]
    @property
    def pg_dsn(self) -> str:
        return (
            f"host={self.postgres_host} port={self.postgres_port} "
            f"dbname={self.postgres_db} user={self.postgres_user} "
            f"password={self.postgres_password}"
        )

    # ── Cross-field validation ────────────────────────────────────────────────
    @model_validator(mode="after")
    def _check_api_keys(self) -> "Settings":
        if self.llm_provider == "anthropic" and not self.anthropic_api_key:
            if self.environment == "production":
                raise ValueError("ANTHROPIC_API_KEY must be set when LLM_PROVIDER=anthropic in production.")
        if self.llm_provider == "openai" and not self.openai_api_key:
            if self.environment == "production":
                raise ValueError("OPENAI_API_KEY must be set when LLM_PROVIDER=openai in production.")
        if self.embedding_provider == "openai" and not self.openai_api_key:
            if self.environment == "production":
                raise ValueError("OPENAI_API_KEY must be set when EMBEDDING_PROVIDER=openai in production.")
        return self


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return the singleton settings instance (cached after first call)."""
    return Settings()
