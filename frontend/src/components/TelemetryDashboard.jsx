import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, AlertTriangle, Info, Zap } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';
const POLL_MS = 3000;

function Sparkline({ data, color = '#00F0FF', height = 48 }) {
  if (!data || data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = (max - min) || 1;
  const w = 200;
  const h = height;
  const pts = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - ((v - min) / range) * (h - 4) - 2;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full drop-shadow-md" style={{ height }}>
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
        style={{ filter: `drop-shadow(0px 4px 6px ${color}40)` }}
      />
      <polyline
        points={`0,${h} ${pts} ${w},${h}`}
        fill={`url(#gradient-${color.replace('#','')})`}
        stroke="none"
      />
      <defs>
        <linearGradient id={`gradient-${color.replace('#','')}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.2" />
          <stop offset="100%" stopColor={color} stopOpacity="0.0" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function KpiCard({ label, value, unit, history, color, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, ease: "easeOut" }}
      className="glass-panel p-6 rounded-[1.5rem] relative flex flex-col gap-3 shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_10px_30px_rgba(0,0,0,0.5)] group overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
      
      <p className="text-gray-400 font-mono text-[10px] uppercase tracking-[0.15em]">{label}</p>
      <div className={`text-3xl font-black ${color} drop-shadow-[0_0_15px_currentColor] leading-none tracking-tight`}>
        {value}<span className="text-sm ml-1.5 opacity-70 font-mono align-baseline">{unit}</span>
      </div>
      {history && <Sparkline data={history} color={color.includes('glowCyan') ? '#00F0FF' : color.includes('yellow') ? '#FACC15' : color.includes('green') ? '#4ADE80' : color.includes('elecPurple') ? '#8A2BE2' : '#F87171'} />}
    </motion.div>
  );
}

function AlertBadge({ alert }) {
  const map = {
    critical: { color: 'text-red-400 border-red-500/40 bg-red-500/10 shadow-[0_0_15px_rgba(248,113,113,0.15)]', icon: <AlertTriangle size={16} /> },
    warning:  { color: 'text-yellow-400 border-yellow-400/40 bg-yellow-500/10 shadow-[0_0_15px_rgba(250,204,21,0.15)]', icon: <Zap size={16} /> },
    info:     { color: 'text-glowCyan border-glowCyan/40 bg-glowCyan/10 shadow-[0_0_15px_rgba(0,240,255,0.15)]', icon: <Info size={16} /> },
  };
  const s = map[alert.severity] || map.info;
  return (
    <motion.div 
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      className={`flex items-start gap-4 border rounded-2xl p-4 text-xs font-mono backdrop-blur-md ${s.color}`}
    >
      <span className="mt-0.5 shrink-0 animate-pulse">{s.icon}</span>
      <span className="leading-relaxed tracking-wide text-[11px]">{alert.msg}</span>
    </motion.div>
  );
}

function BarChart({ data, labels, color = '#00F0FF' }) {
  if (!data || data.length === 0) return null;
  const max = Math.max(...data) || 1;
  return (
    <div className="flex items-end gap-1.5 w-full h-32 relative">
      <div className="absolute inset-0 border-b border-white/10 pointer-events-none"></div>
      {data.map((v, i) => (
        <motion.div
          key={i}
          className="flex-1 rounded-t-sm shadow-[0_0_10px_currentColor] relative group"
          style={{ backgroundColor: color, color }}
          initial={{ height: 0 }}
          animate={{ height: `${Math.max((v / max) * 100, 5)}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          title={`${labels?.[i]}: ${v}`}
        >
          <div className="absolute inset-x-0 bottom-full mb-1 text-[8px] font-mono text-center opacity-0 group-hover:opacity-100 transition-opacity" style={{ color }}>{v}</div>
        </motion.div>
      ))}
    </div>
  );
}

export default function TelemetryDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const intervalRef = useRef(null);

  const fetchTelemetry = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/telemetry`);
      if (!res.ok) throw new Error('bad response');
      const json = await res.json();
      setData(json);
      setError(false);
    } catch {
      setError(true);
    }
  };

  useEffect(() => {
    fetchTelemetry();
    intervalRef.current = setInterval(fetchTelemetry, POLL_MS);
    return () => clearInterval(intervalRef.current);
  }, []);

  if (error && !data) {
    return (
      <div className="flex items-center justify-center h-full text-red-400 font-mono text-sm flex-col gap-4">
        <AlertTriangle size={48} className="animate-pulse shadow-[0_0_30px_rgba(248,113,113,0.4)] rounded-full" />
        <p className="tracking-widest uppercase">Telemetry Stream Unreachable</p>
        <p className="text-xs text-gray-400 px-4 py-2 border border-white/5 rounded-lg bg-black/50">Run: <code className="text-glowCyan">python -m uvicorn api:app --reload --port 8000</code></p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center h-full text-glowCyan font-mono text-sm animate-pulse tracking-widest gap-3">
        <div className="w-5 h-5 border-2 border-glowCyan border-t-transparent rounded-full animate-spin"></div>
        CONNECTING TO TELEMETRY CORE...
      </div>
    );
  }

  const h = data.history;

  return (
    <div className="flex flex-col h-full w-full p-6 md:p-10 overflow-y-auto scrollbar-thin scrollbar-thumb-glowCyan/20 z-10 relative">
      
      {/* Title */}
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-white tracking-widest uppercase drop-shadow-[0_0_15px_rgba(255,255,255,0.4)]">
            Telemetry Core
          </h2>
          <p className="text-glowCyan/60 font-mono text-xs uppercase tracking-[0.2em] mt-2 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-glowCyan/60 animate-pulse"></span>
            Live · 3s Sync · {new Date(data.timestamp).toLocaleTimeString()}
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs font-mono text-green-400 bg-green-500/10 border border-green-500/30 px-4 py-2 rounded-full shadow-[0_0_15px_rgba(34,197,94,0.1)]">
          <div className="w-2 h-2 rounded-full bg-green-400 shadow-[0_0_8px_#4ADE80] animate-pulse" />
          STREAM ACTIVE
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <KpiCard label="Pack Voltage"      value={data.pack_voltage}      unit="V"   history={h.pack_voltage} color="text-glowCyan"   delay={0.1} />
        <KpiCard label="State of Charge"   value={data.soc}               unit="%"   history={h.soc}          color="text-green-400" delay={0.2} />
        <KpiCard label="Cell Temperature"  value={data.cell_temp}         unit="°C"  history={h.cell_temp}    color={data.cell_temp > 38 ? 'text-red-400' : 'text-yellow-400'} delay={0.3} />
        <KpiCard label="Motor RPM"         value={data.motor_rpm.toLocaleString()} unit="RPM" history={h.motor_rpm} color="text-elecPurple" delay={0.4} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <KpiCard label="Inverter Current"  value={data.inverter_current}  unit="A"   color="text-glowCyan"   delay={0.5} />
        <KpiCard label="Cooling Duty"      value={data.cooling_duty}      unit="%"   color="text-yellow-400" delay={0.6} />
        <KpiCard label="Cell Balance Δ"    value={data.cell_balance_delta} unit="mV" color={data.cell_balance_delta > 10 ? 'text-red-400' : 'text-green-400'} delay={0.7} />
        <KpiCard label="Est. Range"        value={data.est_range_km}      unit="km"  color="text-glowCyan"   delay={0.8} />
      </div>

      {/* Charts + Alerts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Motor RPM bar chart */}
        <div className="lg:col-span-2 glass-panel rounded-[2rem] p-8 min-h-[250px] flex flex-col shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_10px_30px_rgba(0,0,0,0.5)]">
          <div className="flex items-center justify-between mb-8 pb-4 border-b border-white/5">
            <h3 className="text-white font-black tracking-[0.15em] uppercase text-xs opacity-90">Motor RPM — Last 60s</h3>
            <Activity size={18} className="text-glowCyan drop-shadow-[0_0_8px_#00F0FF]" />
          </div>
          <div className="flex-1 flex flex-col justify-end pt-2">
            <BarChart data={h.motor_rpm} labels={h.labels && h.labels.map(String)} color="#8A2BE2" />
            <div className="flex justify-between mt-4 text-[9px] font-mono text-gray-500 tracking-widest uppercase">
              <span>{h.labels?.[0]}</span>
              <span>{h.labels?.[Math.floor(h.labels.length / 2)]}</span>
              <span>NOW</span>
            </div>
          </div>
        </div>

        {/* Alerts */}
        <div className="glass-panel rounded-[2rem] p-8 flex flex-col shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_10px_30px_rgba(0,0,0,0.5)]">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/5">
             <h3 className="text-white font-black tracking-[0.15em] uppercase text-xs opacity-90">Live Alerts</h3>
             <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
          </div>
          <div className="flex-1 flex flex-col gap-4 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-white/10">
            <AnimatePresence>
              {data.alerts.map(a => <AlertBadge key={a.id} alert={a} />)}
            </AnimatePresence>
          </div>
          <div className="mt-5 pt-4 border-t border-white/5 text-[10px] font-mono text-gray-500 tracking-widest flex justify-between items-center bg-black/20 p-3 rounded-xl border-l-[3px] border-l-glowCyan">
            <div>DTCs <span className={`ml-1 font-bold ${data.dtc_count > 0 ? 'text-red-400' : 'text-green-400'}`}>{data.dtc_count}</span></div>
            <div>Charger <span className="text-glowCyan ml-1">{data.charger_status}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
