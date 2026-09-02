from Base import EMBEDDING_MODEL
from langchain_huggingface import HuggingFaceEmbeddings

def get_embedding_model():
    embeddings = HuggingFaceEmbeddings(
        model_name = EMBEDDING_MODEL
    )
    return embeddings
