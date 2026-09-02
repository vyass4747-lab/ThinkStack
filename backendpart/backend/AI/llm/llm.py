# from langchain-google-genai import ChatGoogleGenerativeAI
from langchain_google_genai import ChatGoogleGenerativeAI


# from config import (
#     LLM_MODEL , 
#     GOOGLE_API_KEY
# )

from Base import (
    LLM_MODEL , 
    GOOGLE_API_KEY
)


def get_llm():
    llm = ChatGoogleGenerativeAI(
        model = LLM_MODEL,
        google_api_key = GOOGLE_API_KEY,
        temperature = 0.3
    )

    return llm