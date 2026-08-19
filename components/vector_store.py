import uuid

# pyrefly: ignore [missing-import]
from pinecone import Pinecone, ServerlessSpec

from config import (
    PINECONE_API_KEY,
    PINECONE_INDEX_NAME
)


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
    # ADD DOCUMENTS
    # ==================================================

    def add_documents(
        self,
        documents,
        embeddings,
        source
    ):

        vectors = []

        for index, document in enumerate(
            documents
        ):

            vector_id = str(
                uuid.uuid4()
            )

            metadata = {

                "source": source,

                "chunk_index": index,

                "text": document

            }

            vectors.append({

                "id": vector_id,

                "values": embeddings[index],

                "metadata": metadata

            })


        # ------------------------------------------
        # UPSERT
        # ------------------------------------------

        self.index.upsert(
            vectors=vectors
        )

        print(
            f"Inserted {len(vectors)} "
            f"vectors into Pinecone."
        )
    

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

        print(
            "Pinecone index cleared."
        )