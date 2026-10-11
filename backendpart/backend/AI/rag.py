from AI.llm.llm import get_llm
from AI.prompts.prompts import get_prompt
from AI.retriever.retriever import get_retriever


class RAGpipeline:

    def __init__(self, vectorstore, document_id=None):
        self.llm = get_llm()
        self.retriver = get_retriever(vectorstore, document_id)
        self.prompt = get_prompt()

    def ask(self, question, history=None):

        docs = self.retriver.invoke(question)

        print("\n========== RETRIEVED DOCUMENTS ==========")

        for i, doc in enumerate(docs, start=1):
            print(f"\n--- CHUNK {i} ---")
            print("METADATA:", doc.metadata)
            print("CONTENT:")
            print(doc.page_content)

        print("==========================================\n")

        context = "\n\n".join(
            [doc.page_content for doc in docs]
        )

        if history is None:
            history = []

        final_prompt = self.prompt.invoke({
            "context": context,
            "question": question,
            "history": history
        })

        response = self.llm.invoke(final_prompt)

        return response.content