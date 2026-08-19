import requests
from bs4 import BeautifulSoup


class WebLoader:

    def load(self, url):

        print(f"\nLoading webpage:")
        print(url)

        headers = {
            "User-Agent": (
                "Mozilla/5.0 "
                "(Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 "
                "(KHTML, like Gecko) "
                "Chrome/151.0.0.0 Safari/537.36"
            )
        }

        response = requests.get(
            url,
            headers=headers,
            timeout=20
        )

        response.raise_for_status()

        soup = BeautifulSoup(
            response.text,
            "html.parser"
        )

        # Remove unnecessary HTML elements
        for element in soup([
            "script",
            "style",
            "nav",
            "footer",
            "header",
            "aside",
            "noscript"
        ]):
            element.decompose()

        # Get readable text
        text = soup.get_text(
            separator=" ",
            strip=True
        )

        if not text:
            raise ValueError(
                "No readable text found on webpage."
            )

        print(
            f"Extracted characters: {len(text)}"
        )

        return text