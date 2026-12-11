from notes.models import Note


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

    notes_context = None
    if document_id is None:
        notes = Note.objects.filter(workspace_id=workspace_id).order_by(
            "title",
            "id",
        )
        notes_context = "\n\n".join(
            f"[Source: Workspace note: {note.title}]\n{note.content}"
            for note in notes
        )

    answer = rag.ask(
        question,
        history=history,
        additional_context=notes_context,
    )

    return answer