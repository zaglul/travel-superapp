# Travel SuperApp — Architecture Overview

## Services

| Service | Port | Technology |
|---------|------|------------|
| Frontend | 3000 | Next.js 14 · TypeScript · Tailwind CSS · App Router |
| Backend | 8000 | FastAPI · Pydantic v2 · SQLAlchemy · Alembic |
| AI Chatbot | 8001 | FastAPI · LangChain · OpenAI / Claude · pgvector |
| PostgreSQL | 5432 | pgvector/pgvector:pg16 |

## Communication Flow

```
Browser (3000)
  │
  ├─► Next.js rewrites /api/backend/*  → Backend (8000)
  └─► Next.js rewrites /api/chatbot/*  → AI Chatbot (8001)

Backend (8000)  ──────────────────────────────────► PostgreSQL (5432)
AI Chatbot (8001) ──► LLM API (OpenAI / Anthropic) + PostgreSQL/pgvector
```

## RAG Pipeline

1. **Ingest** — `POST /ingest` on the chatbot service accepts raw documents.
2. **Chunk** — `RecursiveCharacterTextSplitter` splits them into ~1000-token chunks with 150-token overlap.
3. **Embed** — OpenAI `text-embedding-3-small` (1536 dims) creates dense vectors.
4. **Store** — LangChain `PGVector` stores chunks + embeddings in PostgreSQL (`langchain_pg_embedding`).
5. **Retrieve** — At query time, the user's message is embedded and the top-K chunks retrieved via HNSW cosine search.
6. **Generate** — Retrieved chunks + user query are sent to the LLM (GPT-4o or Claude Sonnet) as a grounded prompt.

## Quick Start

```bash
# 1. Copy and fill environment variables
cp backend/.env.example backend/.env
cp ai-chatbot/.env.example ai-chatbot/.env   # set OPENAI_API_KEY or ANTHROPIC_API_KEY

# 2. Start all services
cd docker
docker compose up --build

# 3. Frontend dev mode (optional, outside Docker)
cd frontend
npm install
npm run dev
```

## Key Directories

```
travel-superapp/
├── frontend/           Next.js App Router source
│   └── src/app/        Pages, layouts, API routes
├── backend/            FastAPI service
│   ├── main.py
│   ├── config.py
│   └── requirements.txt
├── ai-chatbot/         LangChain RAG service
│   ├── main.py
│   ├── rag_engine.py
│   ├── config.py
│   └── requirements.txt
├── database/
│   └── init.sql        Schema + pgvector setup
└── docker/
    ├── docker-compose.yml
    ├── Dockerfile.backend
    └── Dockerfile.chatbot
```
