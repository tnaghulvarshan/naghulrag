import os
from dotenv import load_dotenv

load_dotenv()


# ==============================
# API KEYS
# ==============================

HF_TOKEN = os.getenv("HF_TOKEN")
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
PINECONE_API_KEY = os.getenv(
    "PINECONE_API_KEY"
)

# ==============================
# MODELS
# ==============================

EMBEDDING_MODEL = "BAAI/bge-large-en-v1.5"

LLM_MODEL = "openai/gpt-oss-120b"


# ==============================
# CHUNKING
# ==============================

CHUNK_SIZE = 500
CHUNK_OVERLAP = 75


# ==============================
# RETRIEVAL
# ==============================

TOP_K = 5
SIMILARITY_THRESHOLD = float(os.getenv("SIMILARITY_THRESHOLD", "0.55"))



# ==========================================
# PINECONE
# ==========================================

PINECONE_INDEX_NAME = os.getenv(
    "PINECONE_INDEX_NAME",
    "rag-index"
)

# ==============================
# VALIDATION
# ==============================

if not HF_TOKEN:
    raise ValueError(
        "HF_TOKEN is missing from .env"
    )

if not GROQ_API_KEY:
    raise ValueError(
        "GROQ_API_KEY is missing from .env"
    )