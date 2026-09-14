import json
import os

_KB_DATA_PATH = os.path.join(os.path.dirname(__file__), '..', 'scratch', 'kb_data.json')

def _load_kb():
    if os.path.exists(_KB_DATA_PATH):
        try:
            with open(_KB_DATA_PATH, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception:
            pass
    return {}

EV_DTC_MAP = _load_kb()

def get_local_diagnostic(query: str, docs: list = None) -> tuple[str, list[str]]:
    query_upper = query.upper()
    if docs:
        top_doc = docs[0]
        content = top_doc.page_content.strip()
        source = top_doc.metadata.get('source', 'OEM EV Technical Manual')
        page = top_doc.metadata.get('page', '?')
        answer = f'**[EXPERT RAG KNOWLEDGE BASE ENGINE]:** Directly retrieved OEM documentation for {query}:\n\n{content}\n\n---\n*(Note: Operating in Local RAG Retrieval mode. Configure GOOGLE_API_KEY in .env to enable real-time Gemini LLM synthesis.)*'
        return answer, [f'{source} (Page {page})']

    matched_key = None
    for key in ['BMS', 'CHG', 'MOT', 'CAN', 'SAF', 'INV']:
        if key in query_upper:
            matched_key = key
            break
    if not matched_key:
        matched_key = 'BMS'

    info = EV_DTC_MAP.get(matched_key, EV_DTC_MAP.get('BMS', {}))
    if not info:
        return 'Diagnostic Information Available', ['System Diagnostics']

    remediations_str = '\n'.join(info.get('remediation', []))
    title = info.get('title', 'EV System Diagnostics')
    subsystem = info.get('subsystem', 'High Voltage System')
    root_cause = info.get('root_cause', 'System diagnostic anomaly detected.')
    safety = info.get('safety', 'HIGH-VOLTAGE SAFETY WARNING: Use rated PPE.')

    answer = (
        f'**[EXPERT DIAGNOSTIC ENGINE]:** {title}\n\n'
        f'**SUBSYSTEM:** {subsystem}\n\n'
        f'**ROOT CAUSE ANALYSIS:**\n{root_cause}\n\n'
        f'**{safety}**\n\n'
        f'**STEP-BY-STEP REMEDIATION ACTIONS:**\n{remediations_str}\n\n'
        f'---\n'
        f'*(Note: Operating in Expert Local Knowledge Engine mode. Configure GOOGLE_API_KEY in .env to enable real-time Gemini LLM synthesis.)*'
    )
    return answer, info.get('sources', ['OEM Diagnostic Manual'])
