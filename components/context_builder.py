class ContextBuilder:

    def build(self, retrieved_documents):

        context = []

        for index, item in enumerate(
            retrieved_documents
        ):

            source = item[
                "metadata"
            ].get(
                "source",
                "Unknown"
            )

            chunk_index = item[
                "metadata"
            ].get(
                "chunk_index",
                "Unknown"
            )

            context.append(
                f"""
--- DOCUMENT CHUNK {index + 1} ---

Source: {source}

Chunk Index: {chunk_index}

Content:
{item["text"]}
"""
            )

        return "\n".join(context)