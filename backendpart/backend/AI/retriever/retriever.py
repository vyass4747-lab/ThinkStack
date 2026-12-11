from Base import TOP_FETCH, TOP_K, LAMBDA_MULT


def get_retriever(vectostore, document_id=None, workspace_id=None):

    search_kwargs = {
        "k": TOP_K,
        "fetch_k": TOP_FETCH,
        "lambda_mult": LAMBDA_MULT
    }

    filters = {}

    if workspace_id is not None:
        filters["workspace_id"] = workspace_id

    if document_id is not None:
        filters["document_id"] = document_id

    if filters:
        if len(filters) == 1:
            search_kwargs["filter"] = filters
        else:
            search_kwargs["filter"] = {
                "$and": [{key: value} for key, value in filters.items()]
            }

    retriever = vectostore.as_retriever(
        search_type="mmr",
        search_kwargs=search_kwargs
    )

    return retriever