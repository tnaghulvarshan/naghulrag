import hashlib
import json
import os
from pathlib import Path

# pyrefly: ignore [missing-import]
from pinecone import Pinecone, ServerlessSpec

from config import (
    PINECONE_API_KEY,
    PINECONE_INDEX_NAME
)

REGISTRY_FILE = Path(__file__).resolve().parent.parent / "document_registry.json"


class VectorStore:

    def __init__(self):

        print("\nInitializing Pinecone...")

        # ------------------------------------------
        # CONNECT TO PINECONE
        # ------------------------------------------

        self.pc = Pinecone(
            api_key=PINECONE_API_KEY
        )

        # ------------------------------------------
        # CREATE INDEX IF NOT EXISTS
        # ------------------------------------------

        existing_indexes = [
            index.name
            for index in self.pc.list_indexes()
        ]

        if PINECONE_INDEX_NAME not in existing_indexes:

            print(
                f"Creating Pinecone index: "
                f"{PINECONE_INDEX_NAME}"
            )

            self.pc.create_index(
                name=PINECONE_INDEX_NAME,
                # BGE-Large-en-v1.5 = 1024 dimensions
                dimension=1024,
                metric="cosine",
                spec=ServerlessSpec(
                    cloud="aws",
                    region="us-east-1"
                )
            )

        else:

            print(
                f"Pinecone index already exists: "
                f"{PINECONE_INDEX_NAME}"
            )

        # ------------------------------------------
        # CONNECT TO INDEX
        # ------------------------------------------

        self.index = self.pc.Index(
            PINECONE_INDEX_NAME
        )

        print(
            "Pinecone initialized successfully."
        )

    # ==================================================
    # REGISTRY MANAGEMENT
    # ==================================================

    def _load_registry(self):
        """Load document metadata registry from JSON file."""
        if not REGISTRY_FILE.exists():
            return {}
        try:
            with open(REGISTRY_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception as e:
            print(f"Warning: Could not read registry file: {e}")
            return {}

    def _save_registry(self, registry):
        """Save document metadata registry to JSON file."""
        try:
            with open(REGISTRY_FILE, "w", encoding="utf-8") as f:
                json.dump(registry, f, indent=2, ensure_ascii=False)
        except Exception as e:
            print(f"Warning: Could not save registry file: {e}")

    def get_documents(self):
        """Return all tracked documents with their metadata."""
        return self._load_registry()

    def get_document(self, source):
        """Get metadata for a specific document by source name."""
        registry = self._load_registry()
        return registry.get(source)

    def document_exists(self, source):
        """Check if a document source already exists in registry."""
        registry = self._load_registry()
        return source in registry

    # ==================================================
    # ADD DOCUMENTS WITH METADATA
    # ==================================================

    def add_documents(
        self,
        documents,
        embeddings,
        source,
        extra_metadata=None
    ):
        """
        Upsert document chunks and vectors into Pinecone with full metadata,
        and update the document metadata registry with only document-level metadata.
        """
        # If document already exists, remove old vectors first to prevent duplicates
        if self.document_exists(source):
            print(f"Existing document '{source}' detected. Replacing old vectors...")
            self.delete_document(source, silent=True)

        source_hash = hashlib.md5(str(source).encode("utf-8")).hexdigest()[:12]
        vectors = []

        for index, document in enumerate(documents):

            vector_id = f"{source_hash}_{index}"

            metadata = {
                "source": str(source),
                "chunk_index": index,
                "total_chunks": len(documents),
                "text": document
            }

            # Merge extra metadata ensuring valid Pinecone metadata types
            if extra_metadata and isinstance(extra_metadata, dict):
                for key, val in extra_metadata.items():
                    if isinstance(val, (str, int, float, bool)):
                        metadata[key] = val
                    elif isinstance(val, list) and all(isinstance(x, str) for x in val):
                        metadata[key] = val
                    elif val is not None:
                        metadata[key] = str(val)

            vectors.append({
                "id": vector_id,
                "values": embeddings[index],
                "metadata": metadata
            })

        # ------------------------------------------
        # UPSERT IN BATCHES (Pinecone recommends <= 100)
        # ------------------------------------------

        batch_size = 100
        for i in range(0, len(vectors), batch_size):
            batch = vectors[i:i + batch_size]
            self.index.upsert(vectors=batch)

        print(
            f"Inserted {len(vectors)} "
            f"vectors into Pinecone."
        )

        # ------------------------------------------
        # UPDATE REGISTRY (Document-level metadata ONLY)
        # ------------------------------------------

        registry = self._load_registry()
        meta_dict = extra_metadata or {}

        registry[source] = {
            "source": source,
            "file_name": meta_dict.get("file_name", source),
            "file_type": meta_dict.get("file_type", "unknown"),
            "file_size": meta_dict.get("file_size", 0),
            "file_size_formatted": meta_dict.get("file_size_formatted", "N/A"),
            "total_chunks": len(documents),
            "created_at": meta_dict.get("created_at", ""),
            "source_path": meta_dict.get("source_path", str(source))
        }

        self._save_registry(registry)

    # ==================================================
    # DELETE DOCUMENT
    # ==================================================

    def delete_document(self, source, silent=False):
        """
        Delete all vectors associated with a document source from Pinecone
        and remove it from the document registry.
        """
        registry = self._load_registry()
        deleted = False
        total_chunks = 0

        if source in registry:
            doc_data = registry.pop(source)
            total_chunks = doc_data.get("total_chunks", 0)
            self._save_registry(registry)
            deleted = True

        # 1. Delete using Pinecone metadata filter
        try:
            self.index.delete(filter={"source": {"$eq": source}})
            deleted = True
            if not silent:
                print(f"Document '{source}' vectors deleted from Pinecone.")
        except Exception:
            # 2. Fallback: delete using deterministic IDs
            source_hash = hashlib.md5(str(source).encode("utf-8")).hexdigest()[:12]
            if total_chunks > 0:
                gen_ids = [f"{source_hash}_{i}" for i in range(total_chunks)]
                for i in range(0, len(gen_ids), 100):
                    try:
                        self.index.delete(ids=gen_ids[i:i + 100])
                    except Exception:
                        pass
                deleted = True
                if not silent:
                    print(f"Document '{source}' ({total_chunks} vectors) deleted from Pinecone.")

        return deleted

    # ==================================================
    # SEARCH
    # ==================================================

    def search(
        self,
        query_embedding,
        top_k=5
    ):

        results = self.index.query(
            vector=query_embedding,
            top_k=top_k,
            include_metadata=True
        )

        return results

    # ==================================================
    # COUNT
    # ==================================================

    def count(self):

        stats = self.index.describe_index_stats()

        return stats.get(
            "total_vector_count",
            0
        )

    # ==================================================
    # CLEAR
    # ==================================================

    def clear(self):

        print(
            "\nDeleting all vectors "
            "from Pinecone..."
        )

        self.index.delete(
            delete_all=True
        )

        self._save_registry({})

        print(
            "Pinecone index and document registry cleared."
        )