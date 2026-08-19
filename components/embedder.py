from huggingface_hub import InferenceClient

from config import (
    HF_TOKEN,
    EMBEDDING_MODEL
)


class Embedder:

    def __init__(self):

        self.client = InferenceClient(
            provider="hf-inference",
            api_key=HF_TOKEN
        )

        self.model = EMBEDDING_MODEL


    def _clean_embedding(self, result):

        if hasattr(result, "tolist"):
            result = result.tolist()

        while (
            isinstance(result, list)
            and len(result) > 0
            and isinstance(result[0], list)
        ):

            result = result[0]

        return result


    def embed_text(self, text):

        result = self.client.feature_extraction(
            text,
            model=self.model
        )

        return self._clean_embedding(result)


    def embed_documents(self, texts):

        embeddings = []

        for index, text in enumerate(texts):

            print(
                f"Embedding "
                f"{index + 1}/{len(texts)}"
            )

            embedding = self.embed_text(text)

            embeddings.append(embedding)

        return embeddings