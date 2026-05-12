from utils.loader import load_documents
from utils.splitter import split_docs
from utils.embedder import get_embeddings
from utils.vectorstore import create_vectorstore, save_vectorstore
from config import DATA_PATH, DB_PATH, EMBEDDING_MODEL

def build_pipeline():
    docs = load_documents(DATA_PATH)
    chunks = split_docs(docs)
    embeddings = get_embeddings(EMBEDDING_MODEL)
    
    db = create_vectorstore(chunks, embeddings)
    save_vectorstore(db, DB_PATH)
    
    return db, embeddings