import sys
sys.path.append('d:/LLM-PRJ/ev-llm-diagnostic-assistant')

def run_test():
    try:
        from utils.llm_openai import load_llm, generate_answer
        from utils.embedder import get_embeddings
        from utils.vectorstore import load_vectorstore
        from config import DB_PATH, EMBEDDING_MODEL
        
        print("Loading LLM...")
        llm = load_llm()
        
        query = "What is the battery temperature limit?"
        
        print("Loading Embeddings...")
        embeddings = get_embeddings(EMBEDDING_MODEL)
        
        import os
        if not os.path.exists(DB_PATH) or not os.listdir(DB_PATH):
            print("ERROR: Vectorstore DB_PATH is empty or missing! No RAG context available!")
            docs = []
        else:
            print("Loading DB...")
            db = load_vectorstore(DB_PATH, embeddings)
            print("Searching docs...")
            docs = db.similarity_search(query, k=3)
            print(f"Found {len(docs)} docs.")
            for i, d in enumerate(docs):
                print(f" -- Doc {i}: {d.page_content[:50]}...")
            
        print("Generating Answer with Gemini...")
        ans = generate_answer(llm, query, docs)
        print("\n=== FINAL ANSWER ===")
        print(ans)
    except Exception as e:
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    run_test()
