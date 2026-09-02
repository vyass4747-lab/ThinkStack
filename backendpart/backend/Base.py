import os
from dotenv import load_dotenv

load_dotenv()

GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")

LLM_MODEL = "gemini-2.5-flash"

EMBEDDING_MODEL = "sentence-transformers/all-MiniLM-L6-v2"

CHROMA_DB_PATH = "chroma_db"

CHUNK_SIZE = 1000
CHUNK_OVERLAP = 200

TOP_K = 4
TOP_FETCH = 10
LAMBDA_MULT = 0.5