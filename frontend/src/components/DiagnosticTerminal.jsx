import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clipboard, Send, Loader2, Wifi, WifiOff, AlertTriangle, Mic, MicOff, Volume2, VolumeX, StopCircle } from 'lucide-react';

import { API_BASE } from '../config';

// Strip markdown/emoji from text before speaking
function cleanForSpeech(text) {
  return text
    .replace(/```[\s\S]*?```/g, 'code block omitted')
    .replace(/`[^`]+`/g, '')
    .replace(/[#*_~>\[\]]/g, '')
    .replace(/https?:\/\/\S+/g, 'link')
    .replace(/[^\w\s.,!?;:()\-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Animated waveform bars shown while TTS is speaking
function VoiceWaveform() {
  return (
    <div className="flex items-end gap-[3px] h-5">
      {[0, 0.15, 0.3, 0.15, 0].map((delay, i) => (
        <motion.div
          key={i}
          className="w-1 bg-glowCyan rounded-full"
          animate={{ height: ['4px', '20px', '4px'] }}
          transition={{ repeat: Infinity, duration: 0.8, delay, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
}

export default function DiagnosticTerminal() {
  const [messages, setMessages] = useState([{
    id: 1, role: 'ai',
    text: 'EV.AI Diagnostic Engine online. Connected to RAG knowledge base.\n\nPaste, type, or speak any EV diagnostic code, error log, or technical question.',
    sources: ['System'], mode: 'system',
  }]);
  const [inputValue, setInputValue] = useState('');
  const [isDetecting, setIsDetecting] = useState(false);
  const [apiMode, setApiMode] = useState('auto');
  const [backendStatus, setBackendStatus] = useState(null);

  // Voice states
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(() => localStorage.getItem('ev_voice') !== 'false');
  const [speechSupported] = useState(() => 'speechSynthesis' in window);

  const chatEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const transcriptRef = useRef('');

  useEffect(() => {
    fetch(`${API_BASE}/api/health`)
      .then(r => r.json())
      .then(data => { setBackendStatus('ok'); setApiMode(data.mode); })
      .catch(() => setBackendStatus('error'));
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isDetecting]);

  // TTS speaker
  const speak = useCallback((text) => {
    if (!voiceEnabled || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(cleanForSpeech(text));
    
    // Load persisted settings from System Config
    utter.rate = Number(localStorage.getItem('ev_voice_rate') || 1.0);
    utter.pitch = Number(localStorage.getItem('ev_voice_pitch') || 1.0);
    utter.lang = localStorage.getItem('ev_voice_lang') || 'en-US';
    
    const voices = window.speechSynthesis.getVoices();
    const voiceName = localStorage.getItem('ev_voice_name');
    const selectedVoice = voices.find(v => v.name === voiceName);
    
    if (selectedVoice) {
      utter.voice = selectedVoice;
    } else {
      // Fallback to Google voice if available
      const preferred = voices.find(v => v.name.toLowerCase().includes('google') && v.lang === utter.lang);
      if (preferred) utter.voice = preferred;
    }

    utter.onstart = () => setIsSpeaking(true);
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utter);
  }, [voiceEnabled]);

  const stopSpeaking = () => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  };

  // Mic toggle
  const toggleMic = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      transcriptRef.current = transcript;
      setInputValue(transcript);
    };
    rec.onend = () => {
      setIsListening(false);
      const captured = transcriptRef.current;
      transcriptRef.current = '';
      if (captured.trim()) {
        setInputValue('');          // clear field immediately — prevents any second submit
        handleDetect(null, captured);
      }
    };
    rec.onerror = () => setIsListening(false);
    recognitionRef.current = rec;
    rec.start();
    setIsListening(true);
  };

  const handlePaste = async () => {
    try { const text = await navigator.clipboard.readText(); setInputValue(prev => prev + text); }
    catch { console.error('Clipboard access denied.'); }
  };

  const handleDetect = async (e, overrideText) => {
    if (e) e.preventDefault();
    const query = overrideText ?? inputValue;
    if (!query.trim() || isDetecting) return;

    const userMsg = { id: Date.now(), role: 'user', text: query };
    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setIsDetecting(true);

    try {
      const res = await fetch(`${API_BASE}/api/diagnose`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, mode: apiMode }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }));
        throw new Error(err.detail || 'Backend error');
      }
      const data = await res.json();
      const aiMsg = {
        id: Date.now() + 1, role: 'ai',
        text: data.answer, sources: data.sources,
        mode: data.mode, model: data.model, dbUsed: data.db_used,
      };
      setMessages(prev => [...prev, aiMsg]);
      speak(data.answer);
    } catch (err) {
      setMessages(prev => [...prev, {
        id: Date.now() + 1, role: 'error',
        text: `Backend unreachable: ${err.message}\n\nMake sure the Python API is running:\n  python -m uvicorn api:app --reload --port 8000`,
      }]);
    } finally {
      setIsDetecting(false);
    }
  };

  const statusColor = backendStatus === 'ok' ? 'text-green-400' : backendStatus === 'error' ? 'text-red-400' : 'text-yellow-400';
  const StatusIcon = backendStatus === 'ok' ? Wifi : WifiOff;

  return (
    <div className="flex flex-col h-full w-full p-4 md:p-8 overflow-hidden relative z-10">
      <div className="flex-1 flex flex-col w-full max-w-5xl mx-auto glass-panel rounded-[2rem] overflow-hidden shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_10px_40px_rgba(0,0,0,0.6)] relative">

        {/* Header */}
        <div className="bg-gradient-to-r from-glowCyan/10 to-transparent border-b border-glowCyan/20 p-5 flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_8px_#ef4444]" />
            <div className="w-3 h-3 rounded-full bg-yellow-500 shadow-[0_0_8px_#eab308]" />
            <div className="w-3 h-3 rounded-full bg-glowCyan shadow-[0_0_12px_#00F0FF]" />
          </div>
          <span className="ml-3 font-mono text-xs md:text-sm tracking-[0.2em] text-glowCyan/90 flex-1 uppercase font-bold drop-shadow-[0_0_5px_rgba(0,240,255,0.5)]">AI_DIAGNOSTIC_TERMINAL</span>

          {/* Mode Selector */}
          <div className="flex items-center gap-2 font-mono text-xs bg-black/40 p-1.5 rounded-full border border-white/5 shadow-inner">
            {['auto', 'online', 'offline'].map(m => (
              <button key={m} onClick={() => setApiMode(m)}
                className={`px-4 py-1.5 rounded-full uppercase tracking-widest transition-all duration-300 ${apiMode === m ? 'bg-glowCyan text-black font-extrabold shadow-[0_0_10px_#00F0FF]' : 'text-gray-500 hover:text-white'}`}>
                {m}
              </button>
            ))}
          </div>

          {/* Voice Toggle */}
          <button
            onClick={() => { setVoiceEnabled(v => !v); if (isSpeaking) stopSpeaking(); }}
            title={voiceEnabled ? 'Mute Voice Output' : 'Enable Voice Output'}
            className={`flex items-center gap-2 font-mono text-xs px-3 py-1.5 rounded-full border transition-all duration-300 ${voiceEnabled ? 'text-glowCyan border-glowCyan/30 bg-glowCyan/10 shadow-[0_0_10px_rgba(0,240,255,0.2)]' : 'text-gray-500 border-white/10 bg-black/40 hover:text-white'}`}>
            {voiceEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
            <span className="hidden sm:inline tracking-wider">{voiceEnabled ? 'VOICE_ON' : 'VOICE_OFF'}</span>
          </button>

          {/* Stop Speaking */}
          <AnimatePresence>
            {isSpeaking && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                onClick={stopSpeaking}
                className="flex items-center gap-2 font-mono text-xs px-3 py-1.5 rounded-full border border-elecPurple/40 bg-elecPurple/10 text-elecPurple hover:bg-elecPurple hover:text-black transition-all duration-300">
                <StopCircle size={14} className="animate-pulse" />
                <span className="hidden sm:inline tracking-wider">STOP</span>
              </motion.button>
            )}
          </AnimatePresence>

          {/* API Status */}
          <div className={`flex items-center gap-2 font-mono text-xs px-3 py-1.5 rounded-full border border-white/5 bg-black/40 ${statusColor}`}>
            <StatusIcon size={14} className={backendStatus === 'ok' ? 'animate-pulse' : ''} />
            <span className="hidden sm:inline tracking-wider">{backendStatus === 'ok' ? 'API_OK' : backendStatus === 'error' ? 'API_OFFLINE' : 'CHECKING...'}</span>
          </div>
        </div>

        {/* Speaking banner */}
        <AnimatePresence>
          {isSpeaking && (
            <motion.div
              initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              className="bg-glowCyan/5 border-b border-glowCyan/20 px-6 py-2 flex items-center gap-4 overflow-hidden">
              <VoiceWaveform />
              <span className="font-mono text-[11px] text-glowCyan/80 uppercase tracking-widest animate-pulse">Voice Output Active...</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Chat Area */}
        <div className="flex-1 p-6 md:p-8 space-y-8 overflow-y-auto scrollbar-thin scrollbar-thumb-glowCyan/30 scrollbar-track-transparent">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div key={msg.id} initial={{ opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>

                {msg.role === 'user' ? (
                  <div className="bg-gradient-to-br from-glowCyan/20 to-glowCyan/5 border border-glowCyan/30 rounded-3xl rounded-tr-sm p-6 max-w-[90%] md:max-w-[75%] shadow-[0_10px_20px_rgba(0,0,0,0.3)] backdrop-blur-md">
                    <div className="flex items-center gap-2 mb-2 text-[10px] font-mono text-glowCyan/50 uppercase tracking-widest">
                      <Mic size={10} /> Voice / Text Input
                    </div>
                    <p className="font-mono text-white whitespace-pre-wrap leading-relaxed text-[13px]">{msg.text}</p>
                  </div>

                ) : msg.role === 'error' ? (
                  <div className="border border-red-500/40 bg-red-500/10 rounded-3xl rounded-tl-sm p-6 max-w-[95%] md:max-w-[80%] backdrop-blur-md">
                    <div className="flex items-center gap-3 text-red-400 font-black uppercase text-xs tracking-[0.15em] mb-4">
                      <AlertTriangle size={18} className="animate-pulse" /> Platform Sequence Failed
                    </div>
                    <p className="text-red-200 font-mono text-[13px] whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                  </div>

                ) : (
                  <div className="glass-panel rounded-3xl rounded-tl-sm p-7 md:p-9 max-w-[95%] md:max-w-[85%] relative shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_10px_30px_rgba(0,0,0,0.5)] group">
                    <div className="absolute top-6 -left-5 md:-left-8 text-3xl drop-shadow-[0_0_15px_#00F0FF] opacity-90 group-hover:scale-110 transition-transform duration-500">🧠</div>
                    <div className="flex flex-wrap items-center justify-between mb-6 gap-4 border-b border-white/5 pb-4">
                      <h4 className="text-white font-black uppercase tracking-[0.2em] text-xs flex items-center gap-4">
                        Analysis Protocol
                        <div className="flex gap-[3px] h-4 items-end opacity-90 overflow-hidden">
                          <motion.div animate={{ height: ['20%','100%','20%'] }} transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }} className="w-1.5 bg-glowCyan rounded-t-sm" />
                          <motion.div animate={{ height: ['40%','80%','40%'] }} transition={{ repeat: Infinity, duration: 1.2, delay: 0.2, ease: 'easeInOut' }} className="w-1.5 bg-elecPurple rounded-t-sm" />
                          <motion.div animate={{ height: ['100%','30%','100%'] }} transition={{ repeat: Infinity, duration: 1.2, delay: 0.4, ease: 'easeInOut' }} className="w-1.5 bg-glowCyan rounded-t-sm" />
                        </div>
                      </h4>
                      <div className="flex items-center gap-3">
                        {/* Replay voice button */}
                        {msg.mode !== 'system' && (
                          <button
                            onClick={() => speak(msg.text)}
                            title="Replay voice"
                            className="p-1.5 rounded-full border border-white/10 text-gray-500 hover:text-glowCyan hover:border-glowCyan/40 transition-all duration-200">
                            <Volume2 size={12} />
                          </button>
                        )}
                        {msg.model && (
                          <span className={`text-[10px] font-mono px-3 py-1 rounded-full border tracking-widest ${msg.mode === 'online' ? 'text-green-400 border-green-400/30 bg-green-500/10' : 'text-yellow-400 border-yellow-400/30 bg-yellow-500/10'}`}>
                            {msg.mode?.toUpperCase()} · {msg.model}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-gray-200 mb-6 leading-[1.8] text-[14px] whitespace-pre-wrap font-sans">{msg.text}</p>
                    {msg.sources && msg.sources.length > 0 && msg.sources[0] !== 'System' && (
                      <div className="space-y-2 mt-6 pt-5 border-t border-white/5">
                        <div className="text-[10px] font-mono text-gray-500 tracking-widest uppercase mb-3">Extracted References:</div>
                        {msg.sources.map((src, i) => {
                          const pageMatch = src.match(/Page (\d+)/i);
                          const pageHash = pageMatch?.[1] ? `#page=${pageMatch[1]}` : '';
                          return (
                            <a key={i} href={`${API_BASE}/api/documents/manuals.pdf${pageHash}`} target="_blank" rel="noopener noreferrer"
                              className="bg-black/40 p-3 rounded-xl border border-white/5 hover:border-glowCyan/50 hover:bg-glowCyan/10 transition-all text-[12px] text-gray-300 hover:text-white font-mono flex items-center gap-3 block group/link">
                              <span className="text-elecPurple group-hover/link:text-glowCyan transition-colors">📄</span> {src}
                              <span className="ml-auto opacity-40 group-hover/link:opacity-100 group-hover/link:text-glowCyan transition-all transform group-hover/link:translate-x-1">↗</span>
                            </a>
                          );
                        })}
                        {msg.dbUsed === false && (
                          <div className="flex items-center gap-2 text-yellow-500/90 font-mono text-[10px] mt-4 bg-yellow-500/5 p-2 rounded-lg border border-yellow-500/20">
                            <AlertTriangle size={12} /> No FAISS index found. Standard LLM knowledge applied. Run `python ingest.py` to enable RAG.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            ))}

            {isDetecting && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} className="flex justify-start">
                <div className="p-5 flex items-center gap-4 text-glowCyan font-mono text-[11px] uppercase tracking-widest glass-panel rounded-2xl border border-glowCyan/30 shadow-[0_0_20px_rgba(0,240,255,0.15)] relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-glowCyan/0 via-glowCyan/10 to-glowCyan/0 animate-shimmer" />
                  <Loader2 className="animate-spin text-elecPurple" size={20} />
                  <span className="animate-pulse">Analyzing · Retrieving Docs · Synchronizing Response...</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div ref={chatEndRef} className="h-4" />
        </div>

        {/* Input Area */}
        <div className="p-6 bg-black/40 backdrop-blur-md border-t border-white/5 relative">
          <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-glowCyan/30 to-transparent" />

          {/* Listening indicator */}
          <AnimatePresence>
            {isListening && (
              <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }}
                className="flex items-center gap-3 mb-3 px-2 text-red-400 font-mono text-[11px] uppercase tracking-widest">
                <motion.div animate={{ scale: [1, 1.3, 1] }} transition={{ repeat: Infinity, duration: 0.8 }}
                  className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_8px_#ef4444]" />
                Listening... Speak your diagnostic query
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleDetect}
            className="flex items-center gap-3 md:gap-4 max-w-5xl mx-auto bg-black/60 p-2 rounded-2xl border border-white/10 shadow-[inset_0_2px_10px_rgba(0,0,0,0.5)] focus-within:border-glowCyan/50 focus-within:bg-glowCyan/5 transition-all duration-300">
            <span className="text-elecPurple font-mono hidden md:block pl-4 font-bold text-lg">➜</span>
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={isListening ? 'LISTENING...' : 'ENTER DIAGNOSTIC CODE, ERROR LOG, OR SPEAK...'}
              className={`flex-1 bg-transparent border-none font-mono tracking-wider text-[11px] md:text-[13px] focus:outline-none focus:ring-0 p-3 transition-colors duration-300 ${isListening ? 'text-red-300 placeholder-red-500/70' : 'text-white placeholder-gray-500/70'}`}
              disabled={isDetecting}
            />

            {/* Mic Button */}
            {speechSupported && (
              <button type="button" onClick={toggleMic} disabled={isDetecting}
                title={isListening ? 'Stop Listening' : 'Start Voice Input'}
                className={`p-3 rounded-xl transition-all duration-300 border relative ${isListening
                  ? 'text-red-400 border-red-500/40 bg-red-500/10 shadow-[0_0_15px_rgba(239,68,68,0.3)]'
                  : 'text-gray-400 hover:text-white hover:bg-white/10 border-transparent'}`}>
                {isListening ? (
                  <>
                    <motion.div animate={{ scale: [1, 1.6, 1], opacity: [0.6, 0, 0.6] }}
                      transition={{ repeat: Infinity, duration: 1.2 }}
                      className="absolute inset-0 rounded-xl bg-red-500/20" />
                    <MicOff size={18} />
                  </>
                ) : (
                  <Mic size={18} />
                )}
              </button>
            )}

            <button type="button" onClick={handlePaste} title="Paste from Clipboard"
              className="p-3 text-gray-400 hover:text-white hover:bg-white/10 rounded-xl transition-all border border-transparent"
              disabled={isDetecting}>
              <Clipboard size={18} />
            </button>

            <button type="submit" disabled={!inputValue.trim() || isDetecting}
              className="px-6 py-3 bg-glowCyan/10 text-glowCyan border border-glowCyan/40 hover:bg-glowCyan hover:text-black rounded-xl font-black tracking-widest text-[11px] md:text-xs uppercase transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-[0_0_15px_rgba(0,240,255,0.4)] group">
              Detect <Send size={14} className="hidden sm:block transform group-hover:translate-x-1 transition-transform" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
