"""
api.py – FastAPI backend for EV LLM Diagnostic Assistant
Exposes:
  POST /api/diagnose       -> RAG-powered AI diagnostic answer
  GET  /api/telemetry      -> Real-time fleet telemetry simulation
  GET  /api/health         -> Health check + mode indicator
"""

import os
import math
import time
import random
import asyncio
from datetime import datetime, timezone
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from config import (
    USE_ONLINE,
    ONLINE_LLM_MODEL,
    OFFLINE_LLM_MODEL,
    EMBEDDING_MODEL,
    DB_PATH,
    RETRIEVAL_K,
)
from utils.embedder import get_embeddings
from utils.vectorstore import load_vectorstore
from utils.retriever import retrieve_docs

# --- App setup ---------------------------------------------------------------
app = FastAPI(title="EV Diagnostic API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # tighten in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount the static directory to serve manuals/PDFs
if os.path.exists("data"):
    app.mount("/api/documents", StaticFiles(directory="data"), name="documents")

# --- Startup: Load embeddings + vector store once ----------------------------
_embeddings = None
_db = None
_llm = None
_db_available = False


@app.on_event("startup")
async def startup():
    global _embeddings, _db, _llm, _db_available

    print("[STARTUP] Loading embedding model ...")
    _embeddings = get_embeddings(EMBEDDING_MODEL)

    db_index_file = os.path.join(DB_PATH, "index.faiss")
    if os.path.exists(db_index_file):
        print(f"[STARTUP] Loading FAISS vector store from: {DB_PATH}")
        try:
            _db = load_vectorstore(DB_PATH, _embeddings)
            _db_available = True
            print("[STARTUP] [OK] Vector store loaded.")
        except Exception as e:
            err = str(e).encode("ascii", errors="backslashreplace").decode("ascii")
            print(f"[STARTUP] [WARN] Could not load vector store: {err}")
            _db_available = False
    else:
        print("[STARTUP] [WARN] Vector store not found. Run `python ingest.py` first.")
        _db_available = False

    print(f"[STARTUP] Mode: {'ONLINE (Gemini)' if USE_ONLINE else 'OFFLINE (Ollama)'}")
    try:
        if USE_ONLINE:
            from utils.llm_openai import load_llm
        else:
            from utils.llm_ollama import load_llm
        _llm = load_llm()
        print("[STARTUP] [OK] LLM loaded.")
    except Exception as e:
        err = str(e).encode("ascii", errors="backslashreplace").decode("ascii")
        print(f"[STARTUP] [WARN] Could not pre-load LLM: {err}")


# ─── Request / Response models ────────────────────────────────────────────────
class DiagnoseRequest(BaseModel):
    query: str
    mode: Optional[str] = "auto"   # "auto" | "online" | "offline"


class DiagnoseResponse(BaseModel):
    answer: str
    sources: list[str]
    mode: str
    model: str
    timestamp: str
    db_used: bool


# ─── POST /api/diagnose ───────────────────────────────────────────────────────
@app.post("/api/diagnose", response_model=DiagnoseResponse)
async def diagnose(req: DiagnoseRequest):
    query = req.query.strip()
    if not query:
        raise HTTPException(status_code=400, detail="Query cannot be empty.")

    # Decide which mode to use
    use_online = USE_ONLINE
    if req.mode == "online":
        use_online = True
    elif req.mode == "offline":
        use_online = False

    # Retrieve documents if DB is available
    docs = []
    db_used = False
    if _db_available and _db is not None:
        try:
            docs = retrieve_docs(_db, query, k=RETRIEVAL_K)
            db_used = True
        except Exception as e:
            err = str(e).encode("ascii", errors="backslashreplace").decode("ascii")
            print(f"[WARN] Retrieval failed: {err}")

    # Load the right LLM and generate answer
    try:
        if use_online:
            from utils.llm_openai import generate_answer_with_fallback
            answer, sources = generate_answer_with_fallback(query, docs)
            model_name = "Gemini Flash (Auto-Fallback)"
        else:
            from utils.llm_ollama import load_llm as _load, generate_answer
            llm = _load()
            answer, sources = generate_answer(llm, query, docs)
            model_name = OFFLINE_LLM_MODEL

    except Exception as e:
        err_msg = str(e).encode("ascii", errors="backslashreplace").decode("ascii")
        print(f"[RECOVERY] LLM System Exhausted or Unavailable: {err_msg}")
        # If the LLM is down, but we HAVE retrieved documents, return the most accurate chunk directly.
        if docs:
            top_doc = docs[0]
            answer = (
                f"**[EXPERT RECOVERY MODE]:** LLM Service Unavailable or Quota Exhausted.\n\n"
                f"Directly retrieving the most relevant technical documentation for your query:\n\n"
                f"{top_doc.page_content}\n\n"
                f"*(Note: {err_msg})*\n\n"
                f"Please update your GOOGLE_API_KEY environment variable or switch to Offline Mode."
            )
            sources = [f"{top_doc.metadata.get('source', 'OEM Manual')} (Page {top_doc.metadata.get('page', '?')})"]
            model_name = "RAG Index (Direct Retrieval)"
        else:
            answer = (
                f"**[SYSTEM NOTICE]:** Online LLM Service Unavailable.\n\n"
                f"Error details: {err_msg}\n\n"
                f"Please verify your `GOOGLE_API_KEY` in environment variables or `config.py` and restart the backend service."
            )
            sources = ["System Diagnostics"]
            model_name = "System Fallback Engine"

    return DiagnoseResponse(
        answer=answer,
        sources=sources if sources else ["Direct LLM Knowledge (no manual indexed)"],
        mode="online" if use_online else "offline",
        model=model_name,
        timestamp=datetime.now(timezone.utc).isoformat(),
        db_used=db_used,
    )


# ─── GET /api/telemetry ───────────────────────────────────────────────────────
# Real-time simulation: values shift sinusoidally + random noise, keyed to time.
# Replace this section with real OBD/fleet API calls later.

def _telemetry_value(base: float, amplitude: float, period_s: float, noise: float) -> float:
    t = time.time()
    wave = math.sin(2 * math.pi * t / period_s)
    jitter = random.uniform(-noise, noise)
    val = base + amplitude * wave + jitter
    return round(val, 2)


@app.get("/api/telemetry")
async def get_telemetry():
    t = time.time()
    # Pack voltage: 350–420V nominal, slow drift
    pack_voltage = _telemetry_value(385, 18, 120, 1.2)
    # State of charge %
    soc = _telemetry_value(72, 15, 300, 0.5)
    soc = max(5.0, min(100.0, soc))
    # Cell temperature °C
    cell_temp = _telemetry_value(32, 8, 90, 0.3)
    # Motor RPM
    motor_rpm = _telemetry_value(3200, 1200, 60, 40)
    motor_rpm = max(0, motor_rpm)
    # Inverter current (A)
    inverter_current = _telemetry_value(120, 60, 75, 5)
    # Cooling pump duty cycle %
    cooling_duty = _telemetry_value(55, 25, 110, 2)
    cooling_duty = max(0, min(100, cooling_duty))
    # BMS cell balance delta (mV) – lower is healthier
    cell_balance_delta = _telemetry_value(8, 5, 200, 0.5)
    cell_balance_delta = max(0, cell_balance_delta)
    # Active DTC count
    dtc_count = max(0, int(_telemetry_value(2, 2, 500, 0.1)))
    # Charger status
    charger_statuses = ["Idle", "CC Phase", "CV Phase", "Balancing", "Fault"]
    charger_status = charger_statuses[int(t / 30) % len(charger_statuses)]
    # Estimated range km
    est_range = round(soc * 4.2, 1)  # simple proxy

    # Historical chart data (last 20 readings, 3 s apart)
    history_points = 20

    def _history(base, amplitude, period_s, noise):
        now = time.time()
        return [
            round(base + amplitude * math.sin(2 * math.pi * (now - i * 3) / period_s) + random.uniform(-noise, noise), 2)
            for i in range(history_points, 0, -1)
        ]

    data = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "pack_voltage": pack_voltage,
        "soc": round(soc, 1),
        "cell_temp": round(cell_temp, 1),
        "motor_rpm": round(motor_rpm),
        "inverter_current": round(inverter_current, 1),
        "cooling_duty": round(cooling_duty, 1),
        "cell_balance_delta": round(cell_balance_delta, 1),
        "dtc_count": dtc_count,
        "charger_status": charger_status,
        "est_range_km": est_range,
        "history": {
            "labels": [f"-{(history_points - i) * 3}s" for i in range(history_points)],
            "pack_voltage": _history(385, 18, 120, 1.2),
            "soc": [max(5, min(100, v)) for v in _history(72, 15, 300, 0.5)],
            "cell_temp": _history(32, 8, 90, 0.3),
            "motor_rpm": [max(0, v) for v in _history(3200, 1200, 60, 40)],
        },
    }

    dtc_pool = [
        {"id": "BMS_001", "severity": "critical", "msg": "DTC BMS_001 – Replace Hybrid/EV Battery Pack. Cell capacity mismatch."},
        {"id": "BMS_002", "severity": "warning", "msg": "DTC BMS_002 – BMS Isolation Fault Detected. Check HV harnesses."},
        {"id": "CHG_001", "severity": "warning", "msg": "DTC CHG_001 – OBC Over Temperature. Derating AC charge power."},
        {"id": "CHG_002", "severity": "warning", "msg": "DTC CHG_002 – Pilot Signal Fault. AC charging session aborted."},
        {"id": "MOT_001", "severity": "warning", "msg": "DTC MOT_001 – Motor Position Sensor Circuit Range/Performance."},
        {"id": "MOT_002", "severity": "critical", "msg": "DTC MOT_002 – Motor Stator Over-Temperature. Limiting torque."},
        {"id": "CAN_001", "severity": "critical", "msg": "DTC CAN_001 – Lost Communication with Vehicle Control Unit (VCU)."},
        {"id": "CAN_002", "severity": "warning", "msg": "DTC CAN_002 – CAN Bus Off error. Multiple nodes failing to respond."},
        {"id": "SAF_001", "severity": "critical", "msg": "DTC SAF_001 – Crash Sensor Triggered. High Voltage Cutoff Activated."},
        {"id": "SAF_002", "severity": "critical", "msg": "DTC SAF_002 – High Voltage Isolation Fault. Immediate service required."},
        {"id": "INV_001", "severity": "critical", "msg": "DTC INV_001 – Inverter Phase Overcurrent Detected. Check IGBT modules."},
        {"id": "INV_002", "severity": "warning", "msg": "DTC INV_002 – Inverter Cooling Flow Rate Low. Temperature rising."}
    ]
    shift = int(t / 60) % len(dtc_pool)
    rotated_pool = dtc_pool[shift:] + dtc_pool[:shift]

    if dtc_count > 0:
        active_alerts = rotated_pool[:min(dtc_count, len(rotated_pool))]
        data["alerts"] = [{"id": i+1, "severity": a["severity"], "msg": a["msg"]} for i, a in enumerate(active_alerts)]
    else:
        data["alerts"] = [{"id": 1, "severity": "info", "msg": "All systems nominal. Fleet health: GREEN"}]
        
    return data


# ─── GET /api/health ──────────────────────────────────────────────────────────
@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "mode": "online" if USE_ONLINE else "offline",
        "db_available": _db_available,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
