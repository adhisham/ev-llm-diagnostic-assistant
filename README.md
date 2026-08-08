# EV.AI Diagnostic Assistant ⚡

A premium, cinematic AI-powered diagnostic dashboard for Electric Vehicles (EVs). This system provides real-time fleet telemetry, RAG-powered technical documentation analysis, and a voice-enabled diagnostic terminal.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Version](https://img.shields.io/badge/version-2.1.0-cyan.svg)
![Status](https://img.shields.io/badge/deployment-live-green.svg)

## 🌟 Key Features

- **🧠 Hybrid Diagnostic Engine**: Seamlessly toggles between Online (Google Gemini) and Offline (Local RAG) modes.
- **🎙️ Voice-Activated Interface**: Integrated Web Speech API for hands-free diagnostic queries and audio-visual responses.
- **📊 Real-time Telemetry Core**: Live simulation of EV pack voltage, SoC, cell temperatures, and motor RPM with historical sparklines.
- **📚 RAG-Powered Knowledge Base**: Instant retrieval of OEM service manuals and technical bulletins using FAISS and Google Cloud Embeddings.
- **🏎️ Premium Cinematic UI**: State-of-the-art cyberpunk design language using React 19, Tailwind CSS, and Framer Motion.

## 🚀 Tech Stack

- **Frontend**: Vite, React 19, Tailwind CSS, Framer Motion, Lucide Icons.
- **Backend**: FastAPI (Python), LangChain, FAISS (Vector DB).
- **AI Models**: Google Gemini 3.1 (Online), Google Generative AI Embeddings.
- **Deployment**: Vercel (Frontend), Render (Backend).

## 🛠️ Installation & Setup

### 1. Backend Setup
```bash
# Navigate to root
pip install -r requirements.txt

# Create .env file
echo "GOOGLE_API_KEY=your_key_here" > .env

# Seed the knowledge base (requires API key)
python seed_knowledge.py

# Start the API
python -m uvicorn api:app --reload --port 8000
```

### 2. Frontend Setup
```bash
cd frontend
npm install

# Create .env
echo "VITE_API_URL=http://127.0.0.1:8000" > .env

# Start dev server
npm run dev
```

## 🌐 Deployment

### Render (Backend)
- Add `GOOGLE_API_KEY` to environment variables.
- The `render.yaml` blueprint is pre-configured.
- **Memory Optimization**: The system uses Google Cloud Embeddings to fit within the 512MB RAM free tier.

### Vercel (Frontend)
- Set `VITE_API_URL` to your Render service URL.
- The `vercel.json` ensures the `frontend` directory  is correctly built.

## 🛡️ Safety Warning
This tool is for diagnostic assistance only. Always follow high-voltage (HV) safety protocols, wear appropriate PPE, and consult official OEM service manuals before performing physical repairs on any electric vehicle.

---
*Designed for the future of sustainable mobility.*
