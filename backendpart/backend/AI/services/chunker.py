from langchain_text_splitters import RecursiveCharacterTextSplitter

from Base import CHUNK_SIZE , CHUNK_OVERLAP

class DocumentChunker():
    @staticmethod
    def split(document):
        splitter = RecursiveCharacterTextSplitter(
            chunk_size = CHUNK_SIZE,
            chunk_overlap = CHUNK_OVERLAP,
            separators=[
                "\n\n",
                "\n",
                ".",
                " "
                ""


            ]
        )

        chunks = splitter.split_documents(document)
        return chunks
    