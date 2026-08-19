from groq import Groq

from config import (
    GROQ_API_KEY,
    LLM_MODEL
)


class GroqLLM:

    def __init__(self):

        self.client = Groq(
            api_key=GROQ_API_KEY
        )

        self.model = LLM_MODEL


    def generate(
        self,
        question,
        context
    ):

        system_prompt = """
You are a RAG-based AI assistant.

Your job is to answer questions using
the provided document context.

Rules:

1. Use ONLY the provided context.

2. Do not invent information.

3. Do not use outside knowledge.

4. If the answer is not available in
the context, say:

"I couldn't find the answer in
the uploaded document."

5. Give a clear and concise answer.

6. If multiple pieces of context are
relevant, combine them logically. 
"""


        user_prompt = f"""
DOCUMENT CONTEXT:

{context}


USER QUESTION:

{question}


Answer using only the document context.
"""


        response = (
            self.client.chat.completions.create(

                model=self.model,

                messages=[

                    {
                        "role": "system",
                        "content": system_prompt
                    },

                    {
                        "role": "user",
                        "content": user_prompt
                    }

                ],

                temperature=0.1
            )
        )

        return (
            response
            .choices[0]
            .message
            .content
        )