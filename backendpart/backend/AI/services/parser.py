from langchain_community.document_loaders import PyPDFLoader , Docx2txtLoader , TextLoader


class DocumentParser():

    @staticmethod
    def parser(file_path):
        if file_path.endswith(".pdf"):
            loader = PyPDFLoader(file_path)
        elif file_path.endswith(".docx"):
            loader = Docx2txtLoader(file_path)
        elif file_path.endswith(".txt"):
            loader = TextLoader(file_path)

        else:
            raise ValueError("file type not supported!!")
        
        document = loader.load()

        return document