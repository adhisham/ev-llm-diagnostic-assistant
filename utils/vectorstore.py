from langchain_community.vectorstores import FAISS

def create_vectorstore(chunks, embeddings):
    db = FAISS.from_documents(chunks, embeddings)
    return db

def save_vectorstore(db, db_path):
    db.save_local(db_path)

def load_vectorstore(db_path, embeddings):
    return FAISS.load_local(db_path, embeddings, allow_dangerous_deserialization=True)
