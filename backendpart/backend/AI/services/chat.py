def ask_question(
    workspace_id,
    question,
    document_id=None,
    history=None
):
    from AI.vectorstore.Load_vectorstore import load_vectorstore
    from AI.rag import RAGpipeline

    vectorstore = load_vectorstore(workspace_id)

    rag = RAGpipeline(
        vectorstore,
        document_id=document_id,
        workspace_id=workspace_id
    )

    answer = rag.ask(
        question,
        history=history
    )

    return answer