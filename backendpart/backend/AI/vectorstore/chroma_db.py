from langchain_chroma import Chroma
from AI.embeddings.embeddings import get_embedding_model
from Base import CHROMA_DB_PATH

def create_vectorstore(chunks , workspace_id):
    embeddings = get_embedding_model()
    vectorstore = Chroma.from_documents(
        documents=chunks,
        embedding=embeddings,
        persist_directory=CHROMA_DB_PATH,
        collection_name = f"workspace_{workspace_id}"
    )
    return vectorstore