from Base import TOP_FETCH ,  TOP_K , LAMBDA_MULT

def get_retriever(vectostore , document_id = None):
    retriver = vectostore.as_retriever(
        search_type = "mmr",
        search_kwargs = {
            "k":TOP_K,
            "fetch_k":TOP_FETCH,
            "lambda_mult":LAMBDA_MULT
        }
    )
    return retriver