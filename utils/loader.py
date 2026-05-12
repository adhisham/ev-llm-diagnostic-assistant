from langchain_community.document_loaders import PyPDFLoader

def load_documents(data_path):
    loader = PyPDFLoader(data_path)
    return loader.load()
