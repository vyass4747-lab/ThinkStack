from AI.llm.llm import get_llm
from AI.prompts.prompts import get_prompt
from AI.retriever.retriever import get_retriever

class RAGpipeline:
    def __init__(self,vectorstore):
        self.llm = get_llm()
        self.retriver = get_retriever(vectorstore)
        self.prompt = get_prompt()

    def ask(self,question):
        docs = self.retriver.invoke(question)

        context = "\n\n".join(
            [doc.page_content for doc in docs]
        )

        final_prompt = self.prompt.invoke({
            "context":context,
            "question":question
        }

        )


        response = self.llm.invoke(final_prompt)

        return response.content