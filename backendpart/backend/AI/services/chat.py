from AI.vectorstore.Load_vectorstore import load_vectorstore
from AI.rag import RAGpipeline


def ask_question(workspace_id, question):

    vectorstore = load_vectorstore(workspace_id)

    rag = RAGpipeline(vectorstore)

    answer = rag.ask(question)

    return answer