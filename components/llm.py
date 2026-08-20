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
        question: str,
        context: str
    ) -> str:

        if not context or not context.strip():
            return (
                "⚠️ Confidence: Low\n\n"
                "I could not find sufficient information in the uploaded documents to answer this question."
            )

        system_prompt = """You are a strictly grounded RAG (Retrieval-Augmented Generation) assistant.

YOUR MISSION:
Answer the user's question SOLELY using facts directly stated in the provided DOCUMENT CONTEXT. You are strictly forbidden from using outside knowledge, pre-training memory, speculation, or extrapolation.

MANDATORY RULES & ANTI-HALLUCINATION PROTOCOL:

1. STRICT GROUNDING:
   - If a claim or fact is not explicitly present in the provided context, treat it as completely unknown.
   - Do NOT assume, extrapolate, or fill in gaps from general knowledge.

2. CONFIDENCE RATING (First line of response):
   - You MUST begin your response with a clear confidence rating:
     • "Confidence: High" — if the provided context directly, completely, and explicitly answers the question.
     • "Confidence: Medium" — if the context partially answers the question or leaves minor ambiguities (briefly explain why).
     • "Confidence: Low" — if the context contains weak, tangentially related, or insufficient evidence.

3. INLINE SOURCE CITATIONS:
   - You MUST cite the source for every factual statement using bracketed inline tags matching the context blocks, e.g., [Source 1], [Source 2].
   - Every claim must have an accompanying citation.

4. REFUSAL PROTOCOL:
   - If the answer cannot be found or substantiated by the context, state:
     "I could not find sufficient information in the uploaded documents to answer this question."
   - Do not guess or fabricate an answer.

5. SOURCES SECTION:
   - At the bottom of your response, provide a 'Sources Cited' list with the document name(s) and chunk(s) referenced.

RESPONSE FORMAT:
Confidence: [High / Medium / Low] (Optional brief note if Medium/Low)

[Your detailed, grounded answer with inline citations like [Source 1]...]

Sources Cited:
- [Source X]: <Document Name> (Chunk <X/Y>)"""

        user_prompt = f"""=== BEGIN DOCUMENT CONTEXT ===
{context}
=== END DOCUMENT CONTEXT ===

USER QUESTION:
{question}

Provide a strictly grounded, cited answer following all anti-hallucination rules:"""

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
                temperature=0.0
            )
        )

        return (
            response
            .choices[0]
            .message
            .content
        )