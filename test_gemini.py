import os
from langchain_google_genai import ChatGoogleGenerativeAI
from config import GOOGLE_API_KEY, ONLINE_LLM_MODEL

os.environ["GOOGLE_API_KEY"] = GOOGLE_API_KEY

try:
    print(f"Testing model: {ONLINE_LLM_MODEL}")
    llm = ChatGoogleGenerativeAI(model=ONLINE_LLM_MODEL)
    # A simple prompt
    res = llm.invoke("Say hello")
    print("AI says:", res.content)
except Exception as e:
    import traceback
    print("Direct call failed!")
    traceback.print_exc()
