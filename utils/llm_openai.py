import os
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.prompts import ChatPromptTemplate
from config import GOOGLE_API_KEY, ONLINE_LLM_MODEL, SYSTEM_PROMPT

os.environ["GOOGLE_API_KEY"] = GOOGLE_API_KEY


def load_llm(model_name=ONLINE_LLM_MODEL):
    if not GOOGLE_API_KEY or not GOOGLE_API_KEY.strip():
        raise ValueError("GOOGLE_API_KEY is not configured in .env or environment variables.")
    return ChatGoogleGenerativeAI(
        model=model_name,
        google_api_key=GOOGLE_API_KEY,
        temperature=0.2,
        max_output_tokens=4096,
    )


def generate_answer_with_fallback(query: str, docs: list) -> tuple[str, list[str]]:
    """
    Tries multiple models in a fallback chain.
    """
    models_to_try = [
        ONLINE_LLM_MODEL,         # User configured default
        "gemini-2.0-flash",       # Stable 2.0
        "gemini-1.5-flash",       # Stable 1.5
        "gemini-1.5-flash-8b",    # Ultra-light 1.5
        "gemini-pro",             # Pro 1.0
    ]

    last_error = None
    for model in models_to_try:
        try:
            print(f"[LLM] Trying model: {model} …")
            llm = load_llm(model)
            return generate_answer(llm, query, docs)
        except Exception as e:
            print(f"[LLM]   -> Model {model} failed: {e}")
            last_error = e
            continue

    # If all fail, throw the last error or handled below in api.py
    raise last_error


def generate_answer(llm, query: str, docs: list) -> tuple[str, list[str]]:
    """
    Returns (answer_text, list_of_sources).
    """
    context_parts = []
    sources = []

    for i, doc in enumerate(docs):
        page = doc.metadata.get("page", "?")
        source = doc.metadata.get("source", "OEM Manual")
        context_parts.append(
            f"[Chunk {i+1} | Source: {source} | Page: {page}]\n{doc.page_content}"
        )
        sources.append(f"{source} (Page {page})")

    context = "\n\n".join(context_parts)

    prompt = ChatPromptTemplate.from_messages([
        ("system", SYSTEM_PROMPT),
        ("human", (
            "Use the following retrieved EV technical documentation to answer the query. "
            "CRITICAL INSTRUCTION: If the query asks for a specific code (e.g. BMS_201, CHG_999) that is not exactly found in the context, "
            "you MUST still provide a generalized diagnostic response for that subsystem (e.g. Battery Management for BMS_, Charging for CHG_) based on the context provided. "
            "NEVER say 'The DTC is not found' if it starts with a known prefix (BMS_, CHG_, MOT_, CAN_, SAF_, INV_). "
            "Be exhaustive, cite page numbers, and flag safety risks.\n\n"
            "=== RETRIEVED CONTEXT ===\n{context}\n"
            "=== END CONTEXT ===\n\n"
            "Query: {query}"
        ))
    ])

    chain = prompt | llm
    result = chain.invoke({"context": context, "query": query})
    return result.content, list(dict.fromkeys(sources))