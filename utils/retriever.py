def retrieve_docs(db, query, k=4):
    return db.similarity_search(query, k=k)
