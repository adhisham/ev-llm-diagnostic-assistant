from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_community.embeddings import FakeEmbeddings
from config import GOOGLE_API_KEY

def get_embeddings(model_name):
    """
    Returns Google Generative AI embeddings if key provided, else FakeEmbeddings fallback.
    Using cloud-based embeddings prevents OOM errors when API key is set.
    """
    if GOOGLE_API_KEY and GOOGLE_API_KEY.strip():
        try:
            return GoogleGenerativeAIEmbeddings(
                model=model_name,
                google_api_key=GOOGLE_API_KEY
            )
        except Exception as e:
            err = str(e).encode("ascii", errors="backslashreplace").decode("ascii")
            print(f"[WARN] Failed to initialize Google embeddings: {err}. Falling back to FakeEmbeddings.")
            return FakeEmbeddings(size=768)
    else:
        print("[WARN] GOOGLE_API_KEY is empty. Using FakeEmbeddings fallback for startup.")
        return FakeEmbeddings(size=768)
