from langchain_community.llms import Ollama
from langchain_core.prompts import ChatPromptTemplate
from config import OFFLINE_LLM_MODEL, SYSTEM_PROMPT


def load_llm():
    return Ollama(model=OFFLINE_LLM_MODEL)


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

    prompt_text = (
        f"{SYSTEM_PROMPT}\n\n"
        "Use the following retrieved EV technical documentation to answer the query. "
        "Be exhaustive, cite page numbers, and flag safety risks.\n\n"
        "=== RETRIEVED CONTEXT ===\n"
        f"{context}\n"
        "=== END CONTEXT ===\n\n"
        f"Query: {query}"
    )

    result = llm.invoke(prompt_text)
    return result, list(dict.fromkeys(sources))
