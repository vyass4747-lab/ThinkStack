from AI.services.parser import DocumentParser
from AI.services.chunker import DocumentChunker
from AI.vectorstore.chroma_db import create_vectorstore


def ingest_document(file_path, workspace_id,document_id,filename):

    documents = DocumentParser.parser(file_path)

    chunks = DocumentChunker.split(documents)

    for chunk in chunks:
        chunk.metadata["workspace_id"] = workspace_id
        chunk.metadata["document_id"] = document_id
        chunk.metadata["filename"] = filename

    create_vectorstore(
        chunks,
        workspace_id
    )