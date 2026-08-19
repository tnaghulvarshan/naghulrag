from config import CHUNK_SIZE, CHUNK_OVERLAP


class TextChunker:

    def __init__(
        self,
        chunk_size=CHUNK_SIZE,
        overlap=CHUNK_OVERLAP
    ):

        self.chunk_size = chunk_size
        self.overlap = overlap


    def clean_text(self, text):

        text = text.replace(
            "\x00",
            " "
        )

        text = " ".join(
            text.split()
        )

        return text.strip()


    def create_chunks(self, text):

        text = self.clean_text(text)

        if not text:
            return []

        chunks = []

        start = 0

        text_length = len(text)

        while start < text_length:

            end = start + self.chunk_size

            chunk = text[start:end].strip()

            if chunk:
                chunks.append(chunk)

            start = end - self.overlap

        return chunks