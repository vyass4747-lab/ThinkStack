# ThinkStack

ThinkStack is an AI-powered document management and
question-answering platform built with Django, React and RAG.

## Features

- User authentication
- Workspace management
- Document upload
- PDF, DOCX and TXT support
- Document processing
- AI-powered document Q&A
- Workspace-based document organization
- RAG-based semantic search

## Tech Stack

### Frontend
- React
- Tailwind CSS

### Backend
- Django
- Django REST Framework

### AI / RAG
- LangChain
- Google Gemini
- ChromaDB
- Embeddings

## Running locally

Backend (from `backendpart/backend`, with the project virtualenv activated):

```bash
python manage.py migrate
python manage.py runserver 127.0.0.1:8000
```

Frontend (from `frontend`):

```bash
npm install
npm run dev
```

The SPA talks to `http://127.0.0.1:8000/` by default; set `VITE_API_URL` to point it
somewhere else. Django only accepts browser origins listed in `CORS_ALLOWED_ORIGINS`
(`localhost:5173` and `127.0.0.1:5173` by default). If you open the app on a different
origin, add it there **and restart the Django server** — settings are read at startup.

## Tests

The default settings point at MySQL and the application user is not allowed to create
databases, so the test suite runs against in-memory SQLite:

```bash
python manage.py test accounts --settings=config.test_settings
```

## RAG Architecture

Document
   ↓
Parser
   ↓
Chunking
   ↓
Embeddings
   ↓
ChromaDB
   ↓
Retriever
   ↓
Context
   ↓
Gemini
   ↓
Answer

## Project Structure

ThinkStack/
├── accounts/
├── workspace/
├── documents/
├── AI/
│   ├── services/
│   ├── embeddings/
│   ├── vectorstore/
│   ├── retriever/
│   ├── llm/
│   ├── prompts/
│   └── rag.py
└── frontend/

## Current Status

🚧 Project under active development.

### Completed
- Document parsing
- Document chunking
- Metadata handling
- Workspace-based Chroma collections
- Embeddings
- Vector retrieval
- RAG pipeline foundation

### In Progress
- Document-specific chat
- Workspace chat
- Source/page references
- Frontend AI chat interface

## Future Improvements

- Chat history
- Better source citations
- Streaming responses
- Improved document processing
- Advanced retrieval techniques