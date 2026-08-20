from datetime import datetime
from pathlib import Path

from components.loader import DocumentLoader
from components.chunker import TextChunker
from components.embedder import Embedder
from components.vector_store import VectorStore
from components.retriever import Retriever
from components.context_builder import ContextBuilder
from components.llm import GroqLLM
from components.web_loader import WebLoader


def format_file_size(size_in_bytes: int) -> str:
    """Format byte size into human readable string."""
    if size_in_bytes < 1024:
        return f"{size_in_bytes} B"
    elif size_in_bytes < 1024 * 1024:
        return f"{size_in_bytes / 1024:.1f} KB"
    elif size_in_bytes < 1024 * 1024 * 1024:
        return f"{size_in_bytes / (1024 * 1024):.1f} MB"
    else:
        return f"{size_in_bytes / (1024 * 1024 * 1024):.2f} GB"


class RAGApplication:

    def __init__(self):

        print(
            "\nInitializing RAG components..."
        )

        # File loader
        self.loader = DocumentLoader()

        # Web loader
        self.web_loader = WebLoader()

        # Text chunker
        self.chunker = TextChunker()

        # Hugging Face BGE embedding
        self.embedder = Embedder()

        # Pinecone Vector Store
        self.vector_store = VectorStore()

        # Retriever
        self.retriever = Retriever(
            self.embedder,
            self.vector_store
        )

        # Context builder
        self.context_builder = ContextBuilder()

        # Groq LLM
        self.llm = GroqLLM()

        print(
            "All RAG components initialized."
        )

    # ==================================================
    # INGEST FILE
    # ==================================================

    def ingest(self, file_path):

        file_path = Path(file_path)

        if not file_path.exists():
            raise FileNotFoundError(f"File not found: {file_path}")

        print("\n==============================")
        print("DOCUMENT INGESTION")
        print("==============================")

        # Collect source file metadata
        file_stat = file_path.stat()
        file_size_bytes = file_stat.st_size
        file_size_formatted = format_file_size(file_size_bytes)
        source_name = file_path.name
        file_type = file_path.suffix.lower()
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        print(f"File: {source_name}")
        print(f"Type: {file_type} | Size: {file_size_formatted}")

        # ----------------------------------------------
        # 1. LOAD DOCUMENT
        # ----------------------------------------------

        print("\n[1] Loading document...")

        text = self.loader.load(
            file_path
        )

        print(
            f"Extracted characters: "
            f"{len(text)}"
        )

        # ----------------------------------------------
        # 2. CHUNK
        # ----------------------------------------------

        print("\n[2] Creating chunks...")

        chunks = self.chunker.create_chunks(
            text
        )

        print(
            f"Created chunks: "
            f"{len(chunks)}"
        )

        # ----------------------------------------------
        # 3. EMBEDDINGS
        # ----------------------------------------------

        print("\n[3] Creating embeddings...")

        embeddings = (
            self.embedder.embed_documents(
                chunks
            )
        )

        # ----------------------------------------------
        # 4. STORE IN PINECONE WITH METADATA
        # ----------------------------------------------

        print("\n[4] Storing in Pinecone...")

        extra_metadata = {
            "file_name": source_name,
            "file_type": file_type,
            "file_size": file_size_bytes,
            "file_size_formatted": file_size_formatted,
            "source_path": str(file_path.resolve()),
            "created_at": timestamp
        }

        self.vector_store.add_documents(
            documents=chunks,
            embeddings=embeddings,
            source=source_name,
            extra_metadata=extra_metadata
        )

        print(
            "\nDocument successfully "
            "stored in Pinecone."
        )

    # ==================================================
    # INGEST WEB URL
    # ==================================================

    def ingest_url(self, url):

        print("\n==============================")
        print("WEB PAGE INGESTION")
        print("==============================")

        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        # ----------------------------------------------
        # 1. LOAD WEBPAGE
        # ----------------------------------------------

        print("\n[1] Loading webpage...")

        text = self.web_loader.load(
            url
        )

        char_count = len(text)
        print(
            f"Extracted characters: "
            f"{char_count}"
        )

        # ----------------------------------------------
        # 2. CHUNK
        # ----------------------------------------------

        print("\n[2] Creating chunks...")

        chunks = self.chunker.create_chunks(
            text
        )

        print(
            f"Created chunks: "
            f"{len(chunks)}"
        )

        # ----------------------------------------------
        # 3. EMBEDDINGS
        # ----------------------------------------------

        print("\n[3] Creating embeddings...")

        embeddings = (
            self.embedder.embed_documents(
                chunks
            )
        )

        # ----------------------------------------------
        # 4. STORE IN PINECONE WITH METADATA
        # ----------------------------------------------

        print("\n[4] Storing in Pinecone...")

        extra_metadata = {
            "file_name": url,
            "file_type": "web",
            "file_size": char_count,
            "file_size_formatted": f"{char_count} chars",
            "source_path": url,
            "created_at": timestamp
        }

        self.vector_store.add_documents(
            documents=chunks,
            embeddings=embeddings,
            source=url,
            extra_metadata=extra_metadata
        )

        print(
            "\nWebpage successfully "
            "stored in Pinecone."
        )

    # ==================================================
    # LIST STORED DOCUMENTS & METADATA
    # ==================================================

    def list_documents(self):
        """Display all stored documents with their metadata."""
        documents = self.vector_store.get_documents()

        print("\n================================================================================")
        print("STORED DOCUMENTS & METADATA")
        print("================================================================================")

        if not documents:
            print("No documents are currently stored in the vector database.")
            print("================================================================================")
            return []

        doc_list = list(documents.values())

        for idx, doc in enumerate(doc_list, 1):
            source = doc.get("source", "Unknown")
            f_type = doc.get("file_type", "N/A")
            f_size = doc.get("file_size_formatted", "N/A")
            chunks = doc.get("total_chunks", 0)
            created_at = doc.get("created_at", "N/A")
            path = doc.get("source_path", "N/A")

            print(f"[{idx}] {source}")
            print(f"    Type: {f_type} | Size: {f_size} | Total Chunks: {chunks} | Date: {created_at}")
            print(f"    Path/URL: {path}")
            print("-" * 80)

        return doc_list

    # ==================================================
    # DELETE DOCUMENT
    # ==================================================

    def delete_document(self, source):
        """Delete a single document and its vectors from Pinecone."""
        print(f"\nDeleting document '{source}'...")
        success = self.vector_store.delete_document(source)
        if success:
            print(f"Successfully deleted document: '{source}'")
        else:
            print(f"Could not find document '{source}' in the database.")
        return success

    # ==================================================
    # UPDATE DOCUMENT
    # ==================================================

    def update_document(self, source, new_path=None):
        """Update/re-index an existing document or replace with a new file."""
        doc_info = self.vector_store.get_document(source)
        target_path = new_path or (doc_info.get("source_path") if doc_info else source)

        if not target_path:
            raise ValueError(f"No valid file path or URL found for document '{source}'")

        print(f"\nUpdating document '{source}' using path/URL: {target_path}...")

        # If it's a URL
        if target_path.startswith(("http://", "https://")):
            self.ingest_url(target_path)
        else:
            # Local file
            self.ingest(target_path)

        print(f"Document '{source}' updated successfully.")

    # ==================================================
    # ASK QUESTION
    # ==================================================

    def ask(self, question):

        # Check database
        if self.vector_store.count() == 0:
            return (
                "No documents or webpages "
                "have been uploaded."
            )

        # ----------------------------------------------
        # 1. RETRIEVE & FILTER
        # ----------------------------------------------

        print(
            "\n[1] Creating query embedding..."
        )

        print(
            "[2] Searching Pinecone & applying similarity threshold..."
        )

        retrieved = (
            self.retriever.retrieve(
                question
            )
        )

        if not retrieved:
            print("[!] No chunks met the similarity threshold.")
            return (
                "Confidence: Low\n\n"
                "⚠️ No relevant document chunks met the minimum similarity threshold for your question. "
                "No answer was generated to prevent hallucination."
            )

        print(
            f"Retrieved {len(retrieved)} chunk(s) passing relevance threshold:"
        )
        for idx, chunk in enumerate(retrieved, start=1):
            src = chunk.get("metadata", {}).get("source", "Unknown")
            sc = chunk.get("score", 0.0)
            print(f"    - [Source {idx}]: {src} (Score: {sc:.4f})")

        # ----------------------------------------------
        # 2. BUILD STRICT CONTEXT
        # ----------------------------------------------

        print(
            "[3] Building strictly grounded context with source tags..."
        )

        context = (
            self.context_builder.build(
                retrieved
            )
        )

        # ----------------------------------------------
        # 3. GROQ GENERATION WITH ANTI-HALLUCINATION
        # ----------------------------------------------

        print(
            "[4] Sending context to Groq (Strict grounding + Confidence rating)..."
        )

        answer = self.llm.generate(
            question=question,
            context=context
        )

        return answer

    # ==================================================
    # DATABASE INFORMATION
    # ==================================================

    def database_info(self):

        count = self.vector_store.count()
        documents = self.vector_store.get_documents()

        print(
            "\n=============================="
        )
        print(
            "PINECONE DATABASE INFORMATION"
        )
        print(
            "=============================="
        )
        print(
            f"Total stored vectors: {count}"
        )
        print(
            f"Total unique documents: {len(documents)}"
        )

        if documents:
            print("\nStored Documents:")
            for source, doc in documents.items():
                print(f"  - {source} ({doc.get('total_chunks', 0)} chunks, {doc.get('file_size_formatted', 'N/A')})")

    # ==================================================
    # CLEAR DATABASE
    # ==================================================

    def clear_database(self):

        self.vector_store.clear()

        print(
            "\nDatabase cleared successfully."
        )


# ======================================================
# MAIN
# ======================================================

def main():

    print("""
============================================

             PYTHON RAG SYSTEM

============================================

Supported Sources:
PDF, TXT, DOCX, RTF, CSV, EXCEL, IMAGES, WEB URL

Embedding:
BAAI/bge-large-en-v1.5 (Hugging Face)

Vector Database:
Pinecone

LLM:
Groq (openai/gpt-oss-120b)

Hallucination Reduction:
✓ Strict Context Injection
✓ Confidence-Based Answering
✓ Mandatory Source Citations
✓ Retrieval Threshold Filtering

============================================
""")

    # Initialize RAG
    rag = RAGApplication()

    # ==================================================
    # MENU LOOP
    # ==================================================

    while True:

        print("""
--------------------------------------------

1. Upload file
2. Add web URL
3. List documents & metadata
4. Update document
5. Delete document
6. Ask question
7. Database information
8. Clear database
9. Exit

--------------------------------------------
""")

        choice = input(
            "Enter choice: "
        ).strip()

        # ==================================================
        # 1. UPLOAD FILE
        # ==================================================

        if choice == "1":

            file_path = input(
                "\nEnter file path: "
            ).strip().strip('"').strip("'")

            if not file_path:
                print("No file path entered.")
                continue

            try:
                rag.ingest(file_path)
            except Exception as e:
                print(f"\nERROR: {e}")

        # ==================================================
        # 2. ADD WEB URL
        # ==================================================

        elif choice == "2":

            url = input(
                "\nEnter web URL: "
            ).strip()

            if not url:
                print("No URL entered.")
                continue

            if not url.startswith(("http://", "https://")):
                print("\nInvalid URL. URL must start with http:// or https://")
                continue

            try:
                rag.ingest_url(url)
            except Exception as e:
                print(f"\nERROR: {e}")

        # ==================================================
        # 3. LIST DOCUMENTS & METADATA
        # ==================================================

        elif choice == "3":

            rag.list_documents()

        # ==================================================
        # 4. UPDATE DOCUMENT
        # ==================================================

        elif choice == "4":

            doc_list = rag.list_documents()

            if not doc_list:
                continue

            selection = input(
                "\nEnter document number or name to update (or 'back'): "
            ).strip()

            if selection.lower() == "back" or not selection:
                continue

            selected_doc = None
            if selection.isdigit():
                idx = int(selection) - 1
                if 0 <= idx < len(doc_list):
                    selected_doc = doc_list[idx]
            else:
                for doc in doc_list:
                    if doc.get("source", "").lower() == selection.lower():
                        selected_doc = doc
                        break

            if not selected_doc:
                print(f"Document '{selection}' not found in the list.")
                continue

            source = selected_doc.get("source")
            current_path = selected_doc.get("source_path", "")

            print(f"\nSelected: '{source}'")
            print(f"Current Path/URL: {current_path}")

            new_path = input(
                "Enter new file path / URL (or press Enter to re-index current path): "
            ).strip().strip('"').strip("'")

            target_path = new_path if new_path else current_path

            try:
                rag.update_document(source, new_path=target_path)
            except Exception as e:
                print(f"\nERROR: {e}")

        # ==================================================
        # 5. DELETE DOCUMENT
        # ==================================================

        elif choice == "5":

            doc_list = rag.list_documents()

            if not doc_list:
                continue

            selection = input(
                "\nEnter document number or name to delete (or 'back'): "
            ).strip()

            if selection.lower() == "back" or not selection:
                continue

            selected_source = None
            if selection.isdigit():
                idx = int(selection) - 1
                if 0 <= idx < len(doc_list):
                    selected_source = doc_list[idx].get("source")
            else:
                for doc in doc_list:
                    if doc.get("source", "").lower() == selection.lower():
                        selected_source = doc.get("source")
                        break

            if not selected_source:
                print(f"Document '{selection}' not found in the list.")
                continue

            confirm = input(
                f"Are you sure you want to delete '{selected_source}' from Pinecone? (yes/no): "
            ).strip().lower()

            if confirm == "yes":
                try:
                    rag.delete_document(selected_source)
                except Exception as e:
                    print(f"\nERROR: {e}")
            else:
                print("Deletion cancelled.")

        # ==================================================
        # 6. ASK QUESTION
        # ==================================================

        elif choice == "6":

            if rag.vector_store.count() == 0:
                print("\nNo documents found. Please upload a file or add a web URL first.")
                continue

            while True:

                question = input(
                    "\nQuestion (type 'back' to return): "
                ).strip()

                if question.lower() == "back":
                    break

                if not question:
                    print("Please enter a question.")
                    continue

                try:
                    answer = rag.ask(question)

                    print("\n================================")
                    print("ANSWER")
                    print("================================")
                    print(answer)
                    print("================================")

                except Exception as e:
                    print(f"\nERROR: {e}")

        # ==================================================
        # 7. DATABASE INFO
        # ==================================================

        elif choice == "7":

            rag.database_info()

        # ==================================================
        # 8. CLEAR DATABASE
        # ==================================================

        elif choice == "8":

            confirmation = input(
                "\nClear ALL documents and webpages from Pinecone? (yes/no): "
            ).strip().lower()

            if confirmation == "yes":
                try:
                    rag.clear_database()
                except Exception as e:
                    print(f"\nERROR: {e}")
            else:
                print("\nDatabase was not cleared.")

        # ==================================================
        # 9. EXIT
        # ==================================================

        elif choice == "9":

            print("\nGoodbye!")
            break

        # ==================================================
        # INVALID CHOICE
        # ==================================================

        else:
            print("\nInvalid choice. Please enter a number between 1 and 9.")


# ======================================================
# START APPLICATION
# ======================================================

if __name__ == "__main__":

    main()