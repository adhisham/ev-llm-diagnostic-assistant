from langchain_google_genai import GoogleGenerativeAIEmbeddings
from config import GOOGLE_API_KEY

def get_embeddings(model_name):
    """
    Returns Google Generative AI embeddings.
    Using cloud-based embeddings prevents OOM errors on Render Free Tier (512MB RAM).
    """
    return GoogleGenerativeAIEmbeddings(
        model=model_name,
        google_api_key=GOOGLE_API_KEY
    )
