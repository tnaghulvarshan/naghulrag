from config import TOP_K, SIMILARITY_THRESHOLD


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
        top_k=TOP_K,
        threshold=SIMILARITY_THRESHOLD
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
        # 3. GET MATCHES & FILTER BY THRESHOLD
        # ==========================================

        matches = results.get(
            "matches",
            []
        )

        retrieved = []

        for match in matches:
            score = float(match.get("score", 0.0))

            # Retrieval Threshold Filtering: Discard low-relevance matches
            if score < threshold:
                continue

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

            retrieved.append({
                "text": document,
                "metadata": metadata,
                "score": score,
                "distance": score
            })

        return retrieved