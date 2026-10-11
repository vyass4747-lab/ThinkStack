from AI.vectorstore.Load_vectorstore import load_vectorstore
from AI.rag import RAGpipeline


def ask_question(
    workspace_id,
    question,
    document_id=None,
    history=None
):

    vectorstore = load_vectorstore(workspace_id)

    rag = RAGpipeline(
        vectorstore,
        document_id
    )

    answer = rag.ask(
        question,
        history=history
    )

    return answer