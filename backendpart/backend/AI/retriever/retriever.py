from Base import TOP_FETCH, TOP_K, LAMBDA_MULT


def get_retriever(vectostore, document_id=None):

    search_kwargs = {
        "k": TOP_K,
        "fetch_k": TOP_FETCH,
        "lambda_mult": LAMBDA_MULT
    }

    if document_id is not None:
        search_kwargs["filter"] = {
            "document_id": document_id
        }

    retriever = vectostore.as_retriever(
        search_type="mmr",
        search_kwargs=search_kwargs
    )

    return retriever