from AI.services.parser import DocumentParser
from AI.services.chunker import DocumentChunker
from AI.vectorstore.chroma_db import create_vectorstore
from AI.rag import RAGpipeline




doc = DocumentParser.parser("E:\ThinkStack\ML5-Sklearn Merged, project 1.pdf")

chunks = DocumentChunker.split(doc)

db = create_vectorstore(chunks)

rag = RAGpipeline(db)

question = input("YOU:")

while True:
    
    question = input("YOU:")
    if question.lower() == "exit":
        break

    response = rag.ask(question)
    print("AI:",response)