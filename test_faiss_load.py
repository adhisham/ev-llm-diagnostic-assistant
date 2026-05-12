import os
from utils.embedder import get_embeddings
from utils.vectorstore import load_vectorstore
from config import EMBEDDING_MODEL, DB_PATH

try:
    print(f"Loading embeddings: {EMBEDDING_MODEL}")
    embeddings = get_embeddings(EMBEDDING_MODEL)
    print("Loading FAISS DB from:", DB_PATH)
    db = load_vectorstore(DB_PATH, embeddings)
    print("Success! Number of items in index:", db.index.ntotal)
except Exception as e:
    import traceback
    print("Failed to load FAISS DB!")
    traceback.print_exc()
