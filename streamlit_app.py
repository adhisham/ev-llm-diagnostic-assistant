import streamlit as st
from config import USE_OPENAI, DB_PATH, EMBEDDING_MODEL
from utils.embedder import get_embeddings
from utils.vectorstore import load_vectorstore
from utils.retriever import retrieve_docs

# 🔥 Dynamic LLM selection
if USE_OPENAI:
    from utils.llm_openai import load_llm, generate_answer
else:
    from utils.llm_ollama import load_llm, generate_answer

st.title("⚡ EV Diagnostic Assistant (RAG)")

query = st.text_input("Ask EV-related question:")

if query:
    embeddings = get_embeddings(EMBEDDING_MODEL)
    db = load_vectorstore(DB_PATH, embeddings)

    docs = retrieve_docs(db, query)

    llm = load_llm()
    answer = generate_answer(llm, query, docs)

    st.subheader("🧠 Answer")
    st.write(answer)

    st.subheader("📄 Sources")
    for doc in docs:
        st.write(doc.page_content[:200])