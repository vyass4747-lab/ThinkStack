from langchain_core.prompts import ChatPromptTemplate


def get_prompt():

    prompt = ChatPromptTemplate.from_messages(
        [
            (
                "system",
                """
You are a helpful AI assistant.

Answer ONLY from the provided context.

If the answer is not available in the context,
reply exactly:

"I could not find the answer in the uploaded documents."

Do not make up information.
"""
            ),

            (
                "human",
                """
Context:

{context}

Question:

{question}
"""
            )
        ]
    )

    return prompt