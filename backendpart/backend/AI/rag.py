from AI.llm.llm import get_llm
from AI.prompts.prompts import get_prompt
from AI.retriever.retriever import get_retriever


class RAGpipeline:

    def __init__(self, vectorstore, document_id=None, workspace_id=None):
        self.llm = get_llm()
        self.retriver = get_retriever(
            vectorstore,
            document_id=document_id,
            workspace_id=workspace_id
        )
        self.prompt = get_prompt()

    def _normalize_history(self, history=None):
        if not history:
            return "No previous conversation history."

        formatted = []
        for entry in history:
            if isinstance(entry, dict):
                role = entry.get("role", "user")
                content = entry.get("content", "")
            elif isinstance(entry, (list, tuple)) and len(entry) >= 2:
                role, content = entry
            else:
                continue

            formatted.append(f"{str(role).title()}: {content}")

        return "\n".join(formatted) if formatted else "No previous conversation history."

    def ask(self, question, history=None, additional_context=None):
        docs = self.retriver.invoke(question)

        print("\n========== RETRIEVED DOCUMENTS ==========")

        context_parts = []
        for i, doc in enumerate(docs, start=1):
            print(f"\n--- CHUNK {i} ---")
            print("METADATA:", doc.metadata)
            print("CONTENT:")
            print(doc.page_content)
            source = (
                doc.metadata.get("filename")
                or doc.metadata.get("source")
                or "Uploaded document"
            )
            source = str(source).replace("\\", "/").rsplit("/", 1)[-1]
            context_parts.append(f"[Source: {source}]\n{doc.page_content}")

        print("==========================================\n")

        if additional_context:
            context_parts.append(additional_context)

        context = "\n\n".join(context_parts)

        if not context.strip():
            context = "No relevant workspace source context was retrieved for this query."

        final_prompt = self.prompt.invoke({
            "context": context,
            "question": question,
            "history": self._normalize_history(history)
        })

        response = self.llm.invoke(final_prompt)

        return response.content