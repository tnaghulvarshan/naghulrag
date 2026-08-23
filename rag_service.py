import os
import shutil
from pathlib import Path
from typing import Optional
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app import RAGApplication, format_file_size

app = FastAPI(title="Python RAG Engine Microservice")

# Enable CORS for Node.js backend and React client
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize RAG Engine singleton
rag = RAGApplication()

# Temporary upload folder
UPLOAD_DIR = Path(__file__).resolve().parent / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)


class QuestionRequest(BaseModel):
    question: str


class URLIngestRequest(BaseModel):
    url: str


@app.get("/api/rag/health")
def health_check():
    return {"status": "ok", "service": "Python RAG Engine"}


@app.post("/api/rag/ask")
def ask_question(req: QuestionRequest):
    question = req.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question cannot be empty")

    if rag.vector_store.count() == 0:
        return {
            "answer": "Confidence: Low\n\nNo documents or webpages have been uploaded to the database yet. Please ask an Admin to upload documents.",
            "retrieved": [],
            "status": "empty_db"
        }

    # Retrieve matching chunks
    retrieved = rag.retriever.retrieve(question)

    if not retrieved:
        return {
            "answer": (
                "Confidence: Low\n\n"
                "⚠️ No relevant document chunks met the minimum similarity threshold for your question. "
                "No answer was generated to prevent hallucination."
            ),
            "retrieved": [],
            "status": "below_threshold"
        }

    # Build context
    context = rag.context_builder.build(retrieved)

    # Generate answer with Groq
    answer = rag.llm.generate(question=question, context=context)

    # Format simplified chunk metadata for UI citations
    chunks_meta = []
    for idx, item in enumerate(retrieved, start=1):
        meta = item.get("metadata", {})
        chunks_meta.append({
            "source_id": idx,
            "source": meta.get("source", "Unknown"),
            "file_type": meta.get("file_type", ""),
            "chunk_index": meta.get("chunk_index", 0),
            "total_chunks": meta.get("total_chunks", 1),
            "score": item.get("score", 0.0),
            "snippet": item.get("text", "")[:280] + ("..." if len(item.get("text", "")) > 280 else "")
        })

    return {
        "answer": answer,
        "retrieved": chunks_meta,
        "status": "success"
    }


@app.post("/api/rag/ingest")
async def ingest_file(file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(status_code=400, detail="Filename is missing")

    dest_path = UPLOAD_DIR / file.filename

    try:
        with open(dest_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        rag.ingest(dest_path)

        # Retrieve saved doc metadata
        doc_meta = rag.vector_store.get_document(file.filename)

        return {
            "success": True,
            "message": f"Successfully ingested {file.filename}",
            "document": doc_meta
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/rag/ingest-multiple")
async def ingest_multiple_files(files: list[UploadFile] = File(...)):
    if not files:
        raise HTTPException(status_code=400, detail="No files provided for ingestion")

    results = []
    successful = 0
    failed = 0

    for file in files:
        if not file.filename:
            continue

        dest_path = UPLOAD_DIR / file.filename
        try:
            with open(dest_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)

            rag.ingest(dest_path)

            doc_meta = rag.vector_store.get_document(file.filename)
            successful += 1
            results.append({
                "filename": file.filename,
                "status": "success",
                "message": f"Successfully ingested {file.filename}",
                "document": doc_meta
            })
        except Exception as e:
            failed += 1
            results.append({
                "filename": file.filename,
                "status": "error",
                "error": str(e),
                "message": f"Failed to ingest {file.filename}: {str(e)}"
            })

    return {
        "success": failed == 0,
        "total": len(files),
        "successful": successful,
        "failed": failed,
        "results": results,
        "message": f"Processed {len(files)} files: {successful} succeeded, {failed} failed."
    }


@app.post("/api/rag/ingest-url")
def ingest_url(req: URLIngestRequest):
    url = req.url.strip()
    if not url.startswith(("http://", "https://")):
        raise HTTPException(status_code=400, detail="Invalid URL format. Must start with http:// or https://")

    try:
        rag.ingest_url(url)
        doc_meta = rag.vector_store.get_document(url)

        return {
            "success": True,
            "message": f"Successfully ingested URL: {url}",
            "document": doc_meta
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/rag/documents")
def list_documents():
    docs = rag.vector_store.get_documents()
    return {"documents": list(docs.values())}


@app.delete("/api/rag/documents/{source:path}")
def delete_document(source: str):
    success = rag.delete_document(source)
    return {"success": success, "source": source}


@app.get("/api/rag/stats")
def get_stats():
    total_vectors = rag.vector_store.count()
    documents = rag.vector_store.get_documents()
    return {
        "total_vectors": total_vectors,
        "total_documents": len(documents),
        "documents": list(documents.values())
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("rag_service:app", host="127.0.0.1", port=8000, reload=False)
