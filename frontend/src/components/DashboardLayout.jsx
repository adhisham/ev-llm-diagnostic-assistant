import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TerminalSquare, Activity, BookOpen, Settings, LogOut, Lock } from 'lucide-react';
import DiagnosticTerminal from './DiagnosticTerminal';
import TelemetryDashboard from './TelemetryDashboard';
import KnowledgeBase from './KnowledgeBase';
import SystemConfig from './SystemConfig';

export default function DashboardLayout({ onLogout }) {
  const [activeTab, setActiveTab] = useState('terminal'); // 'terminal', 'telemetry', 'manuals', 'settings'

  const navItems = [
    { id: 'terminal', label: 'Diagnostic Terminal', icon: <TerminalSquare size={18} /> },
    { id: 'telemetry', label: 'Fleet Telemetry', icon: <Activity size={18} /> },
    { id: 'manuals', label: 'Knowledge Base', icon: <BookOpen size={18} /> },
    { id: 'settings', label: 'System Config', icon: <Settings size={18} /> },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'terminal':
        return <DiagnosticTerminal />;
      case 'telemetry':
        return <TelemetryDashboard />;
      case 'manuals':
        return <KnowledgeBase />;
      case 'settings':
        return <SystemConfig />;
      default:
        return <DiagnosticTerminal />;
    }
  };

  return (
    <div className="flex h-screen w-full bg-darkBg text-white overflow-hidden font-sans selection:bg-glowCyan selection:text-black">

      {/* Modern Sci-Fi Background FX */}
      <div className="absolute inset-0 bg-circuit opacity-[0.02] pointer-events-none"></div>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-cyberBlue/10 via-darkBg to-black pointer-events-none"></div>

      {/* Sidebar Navigation */}
      <nav className="w-[280px] flex flex-col glass-panel border-r border-white/5 z-20 relative bg-darkBg/60 backdrop-blur-2xl shadow-[5px_0_30px_rgba(0,0,0,0.5)]">
        <div className="p-8 border-b border-white/5 flex items-center justify-between">
          <div className="font-black text-2xl tracking-widest text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">EV.AI<span className="text-glowCyan">_</span></div>
          <motion.div 
             animate={{ rotate: 360 }}
             transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
             className="text-2xl drop-shadow-[0_0_10px_rgba(0,240,255,0.8)] leading-none text-glowCyan"
          >
             ⚡
          </motion.div>
        </div>

        <div className="flex-1 py-8 space-y-3 px-5 overflow-y-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl font-mono text-xs tracking-widest uppercase transition-all duration-300 relative group overflow-hidden ${
                 activeTab === item.id
                ? 'text-black bg-glowCyan shadow-[0_0_20px_rgba(0,240,255,0.4)] font-bold border border-glowCyan'
                : 'text-gray-400 border border-transparent hover:text-white hover:bg-white/5 hover:border-white/10'
                }`}
            >
              {activeTab === item.id && (
                <motion.div layoutId="sidebar-active" className="absolute inset-0 bg-gradient-to-r from-glowCyan to-neonBlue opacity-90 -z-10"></motion.div>
              )}
              {activeTab !== item.id && (
                <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/5 to-white/0 -translate-x-full group-hover:animate-shimmer"></div>
              )}
              <span className={`transition-transform duration-300 ${activeTab === item.id ? 'scale-110' : ''}`}>
                 {item.icon}
              </span>
              <span className="mt-0.5">{item.label}</span>
            </button>
          ))}
        </div>

        <div className="p-5 border-t border-white/5 bg-black/20">
          <div className="bg-black/40 p-5 rounded-2xl border border-white/5 mb-4 shadow-[inset_0_2px_10px_rgba(0,0,0,0.3)]">
            <div className="text-[9px] text-gray-500 font-mono mb-3 tracking-widest uppercase">Operator Status</div>
            <div className="flex items-center gap-3 text-sm text-white font-mono">
              <div className="relative flex items-center justify-center w-3 h-3">
                 <div className="absolute w-full h-full rounded-full bg-green-500 animate-ping opacity-70"></div>
                 <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_#22c55e]"></div>
              </div>
              <span className="tracking-wider">NODE_ACTIVE</span>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-4 rounded-xl border border-red-500/20 text-red-400 hover:bg-red-500 hover:text-black font-mono text-[11px] uppercase tracking-widest transition-all duration-300"
          >
            <LogOut size={14} /> Disconnect
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 relative z-10 flex flex-col h-screen overflow-hidden">
        {/* Top Navbar / Title Bar */}
        <header className="h-20 border-b border-white/5 glass-panel bg-darkBg/40 flex items-center justify-between px-8 shrink-0 shadow-sm backdrop-blur-md">
          <h1 className="text-white font-black tracking-widest uppercase text-sm md:text-lg flex items-center gap-3">
            <span className="text-glowCyan opacity-90 drop-shadow-[0_0_8px_rgba(0,240,255,0.5)]">//{activeTab}</span>
          </h1>
          <div className="flex items-center gap-4">
             <div className="h-6 w-[1px] bg-white/10 hidden md:block"></div>
             <div className="text-[10px] font-mono text-gray-400 tracking-[0.2em] uppercase flex items-center gap-2">
               <Lock size={12} className="text-glowCyan" />
               SYSTEM SECURED
             </div>
          </div>
        </header>

        {/* Dynamic View Component */}
        <div className="flex-1 relative overflow-hidden bg-gradient-to-b from-transparent to-black/30">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.99 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="h-full w-full"
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

    </div>
  );
}
