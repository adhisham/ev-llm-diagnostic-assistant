"""
ingest.py – Run this ONCE to load `data/manuals.pdf`, chunk it,
and persist the FAISS vector index to `embeddings/faiss_index`.

Usage:
    python ingest.py
"""

import os
import sys

from utils.loader import load_documents
from utils.splitter import split_docs
from utils.embedder import get_embeddings
from utils.vectorstore import create_vectorstore, save_vectorstore
from config import DATA_PATH, DB_PATH, EMBEDDING_MODEL


def main():
    print(f"[1/4] Loading documents from: {DATA_PATH}")
    if not os.path.exists(DATA_PATH):
        print(f"ERROR: {DATA_PATH} not found. Please place your EV manual PDF there.")
        sys.exit(1)

    docs = load_documents(DATA_PATH)
    print(f"      Loaded {len(docs)} page(s).")

    print("[2/4] Splitting documents into chunks …")
    chunks = split_docs(docs)
    print(f"      Created {len(chunks)} chunk(s).")

    print(f"[3/4] Building embeddings with model: {EMBEDDING_MODEL}")
    embeddings = get_embeddings(EMBEDDING_MODEL)

    print("[4/4] Creating & saving FAISS vector store …")
    db = create_vectorstore(chunks, embeddings)
    save_vectorstore(db, DB_PATH)

    print(f"\n✅ Done! Vector store saved to: {DB_PATH}")


if __name__ == "__main__":
    main()
