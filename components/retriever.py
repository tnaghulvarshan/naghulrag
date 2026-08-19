from config import TOP_K


class Retriever:

    def __init__(
        self,
        embedder,
        vector_store
    ):

        self.embedder = embedder

        self.vector_store = vector_store


    def retrieve(
        self,
        question,
        top_k=TOP_K
    ):

        # ==========================================
        # 1. EMBED QUESTION
        # ==========================================

        query_embedding = (
            self.embedder.embed_text(
                question
            )
        )


        # ==========================================
        # 2. SEARCH PINECONE
        # ==========================================

        results = self.vector_store.search(

            query_embedding,

            top_k
        )


        # ==========================================
        # 3. GET MATCHES
        # ==========================================

        matches = results.get(
            "matches",
            []
        )


        retrieved = []


        # ==========================================
        # 4. PROCESS RESULTS
        # ==========================================

        for match in matches:

            metadata = (
                match.get(
                    "metadata",
                    {}
                )
            )

            document = metadata.get(
                "text",
                ""
            )

            score = match.get(
                "score",
                0
            )


            retrieved.append({

                "text": document,

                "metadata": metadata,

                "distance": score

            })


        return retrieved