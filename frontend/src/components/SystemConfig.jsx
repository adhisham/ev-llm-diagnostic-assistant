import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Settings, Cpu, Database, Mic, Volume2, Globe, WifiOff,
  CheckCircle2, AlertTriangle, RefreshCw, Save, ChevronDown,
  Zap, Server, Brain, SlidersHorizontal, Info
} from 'lucide-react';

import { API_BASE } from '../config';

// ─── Reusable UI ──────────────────────────────────────────────────────────────
function SectionCard({ icon, title, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-panel rounded-2xl border border-white/5 overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.4)]"
    >
      <div className="flex items-center gap-3 px-6 py-4 border-b border-white/5 bg-gradient-to-r from-glowCyan/5 to-transparent">
        <span className="text-glowCyan">{icon}</span>
        <h2 className="font-mono text-xs tracking-[0.2em] uppercase text-white font-bold">{title}</h2>
      </div>
      <div className="p-6 space-y-5">{children}</div>
    </motion.div>
  );
}

function Toggle({ value, onChange, label, sublabel }) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <div className="text-sm text-white font-mono tracking-wide">{label}</div>
        {sublabel && <div className="text-[11px] text-gray-500 mt-0.5">{sublabel}</div>}
      </div>
      <button
        onClick={() => onChange(!value)}
        className={`relative w-12 h-6 rounded-full transition-all duration-300 border ${value ? 'bg-glowCyan/20 border-glowCyan/50 shadow-[0_0_12px_rgba(0,240,255,0.3)]' : 'bg-black/60 border-white/10'}`}
      >
        <motion.div
          animate={{ x: value ? 24 : 2 }}
          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          className={`absolute top-1 w-4 h-4 rounded-full shadow-md ${value ? 'bg-glowCyan' : 'bg-gray-600'}`}
        />
      </button>
    </div>
  );
}

function SliderRow({ label, value, min, max, step, unit, onChange }) {
  return (
    <div>
      <div className="flex justify-between mb-2">
        <span className="text-sm text-white font-mono tracking-wide">{label}</span>
        <span className="text-glowCyan font-mono text-sm font-bold">{value}{unit}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-[#00F0FF] bg-white/10"
      />
      <div className="flex justify-between mt-1 text-[10px] font-mono text-gray-600">
        <span>{min}{unit}</span><span>{max}{unit}</span>
      </div>
    </div>
  );
}

function SelectRow({ label, value, options, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm text-white font-mono tracking-wide shrink-0">{label}</span>
      <div className="relative">
        <select
          value={value}
          onChange={e => onChange(e.target.value)}
          className="appearance-none bg-black/60 border border-white/10 text-white font-mono text-xs px-4 py-2 pr-8 rounded-xl focus:outline-none focus:border-glowCyan/50 cursor-pointer tracking-widest"
        >
          {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
      </div>
    </div>
  );
}

function StatusBadge({ ok, label }) {
  return (
    <span className={`flex items-center gap-1.5 text-[11px] font-mono px-3 py-1 rounded-full border ${ok ? 'text-green-400 border-green-400/30 bg-green-500/10' : 'text-red-400 border-red-400/30 bg-red-500/10'}`}>
      {ok ? <CheckCircle2 size={11} /> : <AlertTriangle size={11} />}
      {label}
    </span>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function SystemConfig() {
  // Backend health
  const [health, setHealth] = useState(null);
  const [checking, setChecking] = useState(false);

  // LLM / RAG settings (local state — real changes need backend restart)
  const [llmMode, setLlmMode] = useState('auto');
  const [onlineModel, setOnlineModel] = useState('gemini-2.5-flash');
  const [offlineModel, setOfflineModel] = useState('llama3');
  const [retrievalK, setRetrievalK] = useState(6);
  const [embeddingModel, setEmbeddingModel] = useState('models/gemini-embedding-001');

  // Voice settings (persisted in localStorage)
  const [voiceEnabled, setVoiceEnabled] = useState(() => localStorage.getItem('ev_voice') !== 'false');
  const [voiceRate, setVoiceRate] = useState(() => Number(localStorage.getItem('ev_voice_rate') || 1.0));
  const [voicePitch, setVoicePitch] = useState(() => Number(localStorage.getItem('ev_voice_pitch') || 1.0));
  const [voiceLang, setVoiceLang] = useState(() => localStorage.getItem('ev_voice_lang') || 'en-US');
  const [availableVoices, setAvailableVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState(() => localStorage.getItem('ev_voice_name') || '');

  // UI preferences
  const [autoScroll, setAutoScroll] = useState(true);
  const [showSources, setShowSources] = useState(true);

  // Save status
  const [saved, setSaved] = useState(false);

  const speechSupported = 'speechSynthesis' in window;
  const micSupported = 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;

  // Load voices
  useEffect(() => {
    if (!speechSupported) return;
    const load = () => {
      const v = window.speechSynthesis.getVoices();
      if (v.length) setAvailableVoices(v);
    };
    load();
    window.speechSynthesis.onvoiceschanged = load;
  }, []);

  // Fetch health on mount
  useEffect(() => { checkHealth(); }, []);

  const checkHealth = async () => {
    setChecking(true);
    try {
      const r = await fetch(`${API_BASE}/api/health`);
      const d = await r.json();
      setHealth(d);
      setLlmMode(d.mode === 'online' ? 'online' : 'offline');
    } catch {
      setHealth(null);
    } finally {
      setChecking(false);
    }
  };

  const handleSave = () => {
    // Persist voice settings to localStorage
    localStorage.setItem('ev_voice', voiceEnabled);
    localStorage.setItem('ev_voice_rate', voiceRate);
    localStorage.setItem('ev_voice_pitch', voicePitch);
    localStorage.setItem('ev_voice_lang', voiceLang);
    localStorage.setItem('ev_voice_name', selectedVoice);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const testVoice = () => {
    if (!speechSupported) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance('EV.AI Diagnostic System online. Voice configuration confirmed.');
    u.rate = voiceRate;
    u.pitch = voicePitch;
    u.lang = voiceLang;
    const voice = availableVoices.find(v => v.name === selectedVoice);
    if (voice) u.voice = voice;
    window.speechSynthesis.speak(u);
  };

  const voiceOptions = availableVoices
    .filter(v => v.lang.startsWith(voiceLang.split('-')[0]))
    .map(v => ({ value: v.name, label: v.name }));

  return (
    <div className="flex flex-col h-full w-full p-4 md:p-8 overflow-y-auto scrollbar-thin scrollbar-thumb-glowCyan/30 scrollbar-track-transparent relative z-10">
      <div className="w-full max-w-4xl mx-auto space-y-6 pb-10">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-white font-black text-xl tracking-widest uppercase flex items-center gap-3">
              <SlidersHorizontal className="text-glowCyan" size={22} />
              System Config
            </h1>
            <p className="text-gray-500 font-mono text-[11px] mt-1 tracking-widest">EV.AI DIAGNOSTIC ENGINE — RUNTIME SETTINGS</p>
          </div>
          <div className="flex items-center gap-3">
            <AnimatePresence>
              {saved && (
                <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
                  className="flex items-center gap-2 text-green-400 font-mono text-[11px] tracking-widest">
                  <CheckCircle2 size={14} /> SAVED
                </motion.div>
              )}
            </AnimatePresence>
            <button onClick={handleSave}
              className="flex items-center gap-2 px-5 py-2.5 bg-glowCyan/10 border border-glowCyan/40 text-glowCyan rounded-xl font-mono text-xs uppercase tracking-widest hover:bg-glowCyan hover:text-black transition-all duration-300 hover:shadow-[0_0_15px_rgba(0,240,255,0.4)]">
              <Save size={14} /> Save Settings
            </button>
          </div>
        </div>

        {/* Backend Status */}
        <SectionCard icon={<Server size={16} />} title="Backend Connection">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-3 flex-wrap">
                <StatusBadge ok={!!health} label={health ? 'API ONLINE' : 'API OFFLINE'} />
                <StatusBadge ok={health?.db_available} label={health?.db_available ? 'FAISS INDEX LOADED' : 'NO VECTOR DB'} />
                <StatusBadge ok={health?.mode === 'online'} label={health?.mode === 'online' ? 'GEMINI ACTIVE' : 'OLLAMA ACTIVE'} />
              </div>
              <div className="font-mono text-[11px] text-gray-500 tracking-widest">{API_BASE}</div>
            </div>
            <button onClick={checkHealth} disabled={checking}
              className="flex items-center gap-2 px-4 py-2 border border-white/10 rounded-xl text-gray-400 hover:text-white hover:border-white/30 font-mono text-xs uppercase tracking-widest transition-all">
              <RefreshCw size={13} className={checking ? 'animate-spin' : ''} /> Recheck
            </button>
          </div>
          {health?.timestamp && (
            <div className="text-[10px] font-mono text-gray-600 tracking-widest">
              Last checked: {new Date(health.timestamp).toLocaleTimeString()}
            </div>
          )}
        </SectionCard>

        {/* LLM Settings */}
        <SectionCard icon={<Brain size={16} />} title="LLM / Model Settings">
          <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-xl p-3 flex items-start gap-2 text-[11px] font-mono text-yellow-400/80 tracking-wide">
            <Info size={12} className="mt-0.5 shrink-0" />
            LLM model changes take effect after restarting the backend (uvicorn api:app --reload).
          </div>
          <SelectRow
            label="Active Mode"
            value={llmMode}
            options={[
              { value: 'auto', label: 'AUTO (Config Default)' },
              { value: 'online', label: 'ONLINE — Gemini API' },
              { value: 'offline', label: 'OFFLINE — Ollama Local' },
            ]}
            onChange={setLlmMode}
          />
          <SelectRow
            label="Online Model"
            value={onlineModel}
            options={[
              { value: 'gemini-2.5-flash', label: 'gemini-2.5-flash (Fast)' },
              { value: 'gemini-2.5-pro', label: 'gemini-2.5-pro (Accurate)' },
              { value: 'gemini-1.5-flash', label: 'gemini-1.5-flash (Stable)' },
            ]}
            onChange={setOnlineModel}
          />
          <SelectRow
            label="Offline Model"
            value={offlineModel}
            options={[
              { value: 'llama3', label: 'llama3' },
              { value: 'mistral', label: 'mistral' },
              { value: 'phi3', label: 'phi3' },
            ]}
            onChange={setOfflineModel}
          />
          <SelectRow
            label="Embedding Model"
            value={embeddingModel}
            options={[
              { value: 'models/gemini-embedding-001', label: 'gemini-embedding-001 (Google Cloud)' },
              { value: 'all-MiniLM-L6-v2', label: 'all-MiniLM-L6-v2 (Local - Warning: OOM risk)' },
            ]}
            onChange={setEmbeddingModel}
          />
        </SectionCard>

        {/* RAG Settings */}
        <SectionCard icon={<Database size={16} />} title="RAG / Vector Store">
          <SliderRow
            label="Retrieval Chunks (K)"
            value={retrievalK} min={1} max={20} step={1} unit=" docs"
            onChange={setRetrievalK}
          />
          <div className="grid grid-cols-2 gap-4 text-[11px] font-mono text-gray-400">
            <div className="bg-black/40 rounded-xl p-4 border border-white/5">
              <div className="text-gray-600 mb-1 uppercase tracking-widest text-[10px]">Index Path</div>
              <div className="text-white">embeddings/faiss_index</div>
            </div>
            <div className="bg-black/40 rounded-xl p-4 border border-white/5">
              <div className="text-gray-600 mb-1 uppercase tracking-widest text-[10px]">Manual Path</div>
              <div className="text-white">data/manuals.pdf</div>
            </div>
          </div>
          <Toggle
            value={showSources}
            onChange={setShowSources}
            label="Show Source References"
            sublabel="Display retrieved document chunks below AI answers"
          />
        </SectionCard>

        {/* Voice Settings */}
        <SectionCard icon={<Volume2 size={16} />} title="Voice Assistant">
          <div className="flex items-center gap-3 flex-wrap">
            <StatusBadge ok={speechSupported} label={speechSupported ? 'TTS SUPPORTED' : 'TTS NOT SUPPORTED'} />
            <StatusBadge ok={micSupported} label={micSupported ? 'MIC SUPPORTED' : 'MIC NOT SUPPORTED'} />
          </div>
          <Toggle
            value={voiceEnabled}
            onChange={setVoiceEnabled}
            label="Voice Output (TTS)"
            sublabel="Speak AI responses aloud after each diagnosis"
          />
          <SelectRow
            label="Language"
            value={voiceLang}
            options={[
              { value: 'en-US', label: 'English (US)' },
              { value: 'en-GB', label: 'English (UK)' },
              { value: 'en-IN', label: 'English (India)' },
            ]}
            onChange={setVoiceLang}
          />
          {voiceOptions.length > 0 && (
            <SelectRow
              label="Voice"
              value={selectedVoice}
              options={[{ value: '', label: 'System Default' }, ...voiceOptions]}
              onChange={setSelectedVoice}
            />
          )}
          <SliderRow
            label="Speech Rate"
            value={voiceRate} min={0.5} max={2} step={0.1} unit="x"
            onChange={setVoiceRate}
          />
          <SliderRow
            label="Pitch"
            value={voicePitch} min={0.5} max={2} step={0.1} unit=""
            onChange={setVoicePitch}
          />
          {speechSupported && (
            <button onClick={testVoice}
              className="flex items-center gap-2 px-5 py-2.5 border border-elecPurple/40 text-elecPurple bg-elecPurple/10 rounded-xl font-mono text-xs uppercase tracking-widest hover:bg-elecPurple hover:text-black transition-all duration-300">
              <Volume2 size={14} /> Test Voice
            </button>
          )}
        </SectionCard>

        {/* UI Preferences */}
        <SectionCard icon={<Settings size={16} />} title="UI Preferences">
          <Toggle
            value={autoScroll}
            onChange={setAutoScroll}
            label="Auto-scroll Chat"
            sublabel="Automatically scroll to latest message"
          />
          <div className="pt-2 border-t border-white/5 grid grid-cols-2 md:grid-cols-3 gap-3 text-[11px] font-mono text-gray-500">
            {[
              { label: 'Frontend', val: 'React + Vite' },
              { label: 'Backend', val: 'FastAPI 2.0' },
              { label: 'Vector DB', val: 'FAISS' },
              { label: 'Embeddings', val: 'Google Cloud' },
              { label: 'Voice API', val: 'Web Speech API' },
              { label: 'Animation', val: 'Framer Motion' },
            ].map(({ label, val }) => (
              <div key={label} className="bg-black/40 rounded-xl p-3 border border-white/5">
                <div className="text-gray-600 uppercase tracking-widest text-[9px] mb-1">{label}</div>
                <div className="text-white tracking-wide">{val}</div>
              </div>
            ))}
          </div>
        </SectionCard>

      </div>
    </div>
  );
}
