import os

from langchain_chroma import Chroma

from AI.embeddings.embeddings import get_embedding_model
from Base import CHROMA_DB_PATH


def load_vectorstore(workspace_id):
    os.makedirs(CHROMA_DB_PATH, exist_ok=True)

    embeddings = get_embedding_model()

    vectorstore = Chroma(
        persist_directory=CHROMA_DB_PATH,
        embedding_function=embeddings,
        collection_name=f"workspace_{workspace_id}"
    )

    return vectorstore