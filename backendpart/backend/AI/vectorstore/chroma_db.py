import os

from langchain_chroma import Chroma

from AI.embeddings.embeddings import get_embedding_model
from Base import CHROMA_DB_PATH


def create_vectorstore(chunks, workspace_id, document_id=None):
    os.makedirs(CHROMA_DB_PATH, exist_ok=True)

    embeddings = get_embedding_model()
    collection_name = f"workspace_{workspace_id}"

    if not chunks:
        return Chroma(
            persist_directory=CHROMA_DB_PATH,
            embedding_function=embeddings,
            collection_name=collection_name
        )

    normalized_chunks = []
    for index, chunk in enumerate(chunks):
        if chunk is None or not getattr(chunk, "page_content", "").strip():
            continue

        metadata = dict(getattr(chunk, "metadata", {}) or {})
        metadata.setdefault("workspace_id", workspace_id)
        if document_id is not None:
            metadata.setdefault("document_id", document_id)
        metadata.setdefault("chunk_index", index)
        chunk.metadata = metadata
        normalized_chunks.append(chunk)

    if not normalized_chunks:
        return Chroma(
            persist_directory=CHROMA_DB_PATH,
            embedding_function=embeddings,
            collection_name=collection_name
        )

    vectorstore = Chroma(
        persist_directory=CHROMA_DB_PATH,
        embedding_function=embeddings,
        collection_name=collection_name
    )

    vectorstore.add_documents(documents=normalized_chunks)
    return vectorstore