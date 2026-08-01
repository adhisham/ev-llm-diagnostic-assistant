import os
import google.generativeai as genai
from config import GOOGLE_API_KEY

genai.configure(api_key=GOOGLE_API_KEY)

try:
    print("Listing available embedding models...")
    for m in genai.list_models():
        if 'embedContent' in m.supported_generation_methods:
            print(f"Model ID: {m.name}")
except Exception as e:
    import traceback
    print("Error listing models!")
    traceback.print_exc()
