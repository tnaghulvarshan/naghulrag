class ContextBuilder:

    def build(self, retrieved_documents):

        if not retrieved_documents:
            return ""

        context = []

        for index, item in enumerate(
            retrieved_documents,
            start=1
        ):

            metadata = item.get(
                "metadata",
                {}
            )

            source = metadata.get(
                "source",
                "Unknown"
            )

            chunk_index = metadata.get(
                "chunk_index",
                "Unknown"
            )

            total_chunks = metadata.get(
                "total_chunks"
            )

            file_type = metadata.get(
                "file_type"
            )

            score = item.get(
                "score",
                item.get("distance", 0.0)
            )

            if total_chunks is not None:
                chunk_str = f"{int(chunk_index) + 1}/{total_chunks}"
            else:
                chunk_str = f"{chunk_index}"

            type_str = f" | Type: {file_type}" if file_type else ""

            context.append(
                f"""[Source {index}]
Document: {source}{type_str}
Chunk: {chunk_str} | Relevance Score: {score:.4f}

Content:
{item["text"]}"""
            )

        return "\n\n----------------------------------------\n\n".join(context)