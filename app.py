from pathlib import Path

from components.loader import DocumentLoader
from components.chunker import TextChunker
from components.embedder import Embedder
from components.vector_store import VectorStore
from components.retriever import Retriever
from components.context_builder import ContextBuilder
from components.llm import GroqLLM
from components.web_loader import WebLoader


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

        # ChromaDB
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

        print("\n==============================")
        print("DOCUMENT INGESTION")
        print("==============================")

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
        # 4. STORE IN CHROMADB
        # ----------------------------------------------

        print("\n[4] Storing in ChromaDB...")

        self.vector_store.add_documents(

            documents=chunks,

            embeddings=embeddings,

            source=file_path.name
        )


        print(
            "\nDocument successfully "
            "stored in ChromaDB."
        )


    # ==================================================
    # INGEST WEB URL
    # ==================================================

    def ingest_url(self, url):

        print("\n==============================")
        print("WEB PAGE INGESTION")
        print("==============================")

        # ----------------------------------------------
        # 1. LOAD WEBPAGE
        # ----------------------------------------------

        print("\n[1] Loading webpage...")

        text = self.web_loader.load(
            url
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
        # 4. STORE IN CHROMADB
        # ----------------------------------------------

        print("\n[4] Storing in ChromaDB...")

        self.vector_store.add_documents(

            documents=chunks,

            embeddings=embeddings,

            source=url
        )


        print(
            "\nWebpage successfully "
            "stored in pinecone."
        )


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
        # 1. RETRIEVE
        # ----------------------------------------------

        print(
            "\n[1] Creating query embedding..."
        )

        print(
            "[2] Searching ChromaDB..."
        )

        retrieved = (
            self.retriever.retrieve(
                question
            )
        )

        print(
            f"Retrieved {len(retrieved)} "
            f"relevant chunks."
        )


        # ----------------------------------------------
        # 2. BUILD CONTEXT
        # ----------------------------------------------

        print(
            "[3] Building context..."
        )

        context = (
            self.context_builder.build(
                retrieved
            )
        )


        # ----------------------------------------------
        # 3. GROQ
        # ----------------------------------------------

        print(
            "[4] Sending context to Groq..."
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

        print(
            "\n=============================="
        )

        print(
            "CHROMADB INFORMATION"
        )

        print(
            "=============================="
        )

        print(
            f"Total stored chunks: {count}"
        )


    # ==================================================
    # CLEAR DATABASE
    # ==================================================

    def clear_database(self):

        self.vector_store.clear()

        print(
            "\nChromaDB cleared successfully."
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
PDF
TXT
DOCX
WEB URL

Embedding:
BAAI/bge-large-en-v1.5

Embedding Provider:
Hugging Face

Vector Database:
pinecone

LLM:
Groq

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
3. Ask question
4. Database information
5. Clear database
6. Exit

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
            ).strip()

            try:

                rag.ingest(
                    file_path
                )

            except Exception as e:

                print(
                    f"\nERROR: {e}"
                )

            file_path = input(
                "\nEnter file path: "
            ).strip()


            try:

                rag.ingest(
                    file_path
                )


            except Exception as e:

                print(
                    f"\nERROR: {e}"
                )


        # ==================================================
        # 2. ADD WEB URL
        # ==================================================

        elif choice == "2":

            url = input(
                "\nEnter web URL: "
            ).strip()


            # Validate URL

            if not url.startswith(
                (
                    "http://",
                    "https://"
                )
            ):

                print(
                    "\nInvalid URL."
                )

                print(
                    "URL must start with "
                    "http:// or https://"
                )

                continue


            try:

                rag.ingest_url(
                    url
                )


            except Exception as e:

                print(
                    f"\nERROR: {e}"
                )


        # ==================================================
        # 3. ASK QUESTION
        # ==================================================

        elif choice == "3":

            if rag.vector_store.count() == 0:

                print(
                    "\nNo documents found."
                )

                print(
                    "Please upload a file "
                    "or add a web URL first."
                )

                continue


            # Question loop

            while True:

                question = input(
                    "\nQuestion "
                    "(type 'back' to return): "
                ).strip()


                # Go back

                if question.lower() == "back":

                    break


                # Empty question

                if not question:

                    print(
                        "Please enter a question."
                    )

                    continue


                try:

                    answer = rag.ask(
                        question
                    )


                    print(
                        "\n================================"
                    )

                    print(
                        "ANSWER"
                    )

                    print(
                        "================================"
                    )

                    print(
                        answer
                    )

                    print(
                        "================================"
                    )


                except Exception as e:

                    print(
                        f"\nERROR: {e}"
                    )


        # ==================================================
        # 4. DATABASE INFO
        # ==================================================

        elif choice == "4":

            rag.database_info()


        # ==================================================
        # 5. CLEAR DATABASE
        # ==================================================

        elif choice == "5":

            confirmation = input(
                "\nClear ALL documents and "
                "webpages from ChromaDB? "
                "(yes/no): "
            ).strip().lower()


            if confirmation == "yes":

                try:

                    rag.clear_database()

                except Exception as e:

                    print(
                        f"\nERROR: {e}"
                    )

            else:

                print(
                    "\nDatabase was not cleared."
                )


        # ==================================================
        # 6. EXIT
        # ==================================================

        elif choice == "6":

            print(
                "\nGoodbye!"
            )

            break


        # ==================================================
        # INVALID CHOICE
        # ==================================================

        else:

            print(
                "\nInvalid choice."
            )

            print(
                "Please enter a number "
                "between 1 and 6."
            )


# ======================================================
# START APPLICATION
# ======================================================

if __name__ == "__main__":

    main()