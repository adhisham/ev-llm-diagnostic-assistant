import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, Lock, User, ChevronRight } from 'lucide-react';

const systemMessages = [
  "Initializing AI Diagnostic Engine...",
  "Establishing Secure Connection...",
  "Loading OEM Knowledge Base...",
  "Scanning Fleet Telemetry...",
  "Synchronizing Neural Pathways..."
];

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState('idle');
  const [msgIndex, setMsgIndex] = useState(0);
  const [isRegistering, setIsRegistering] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setMsgIndex((curr) => (curr + 1) % systemMessages.length);
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  const handleLogin = (e) => {
    e.preventDefault();
    if (!email || !password) {
      setStatus('error');
      setTimeout(() => setStatus('idle'), 2000);
      return;
    }
    
    setStatus('loading');
    setTimeout(() => {
      setStatus('success');
      setTimeout(() => {
         onLogin();
      }, 1200);
    }, 2500); 
  };

  return (
    <div className="relative min-h-screen w-full bg-darkBg flex items-center justify-center overflow-hidden font-sans selection:bg-glowCyan selection:text-black">
      
      {/* Premium Cinematic Background */}
      <div className="absolute inset-0 bg-circuit"></div>
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-darkBg/80 to-darkBg"></div>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyberBlue/40 via-darkBg/80 to-darkBg mix-blend-screen pointer-events-none"></div>
      
      {/* Floating Glowing Orbs */}
      <motion.div 
         animate={{ y: [0, -40, 0], x: [0, 30, 0], opacity: [0.4, 0.7, 0.4] }}
         transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
         className="absolute top-1/3 left-1/4 w-96 h-96 bg-glowCyan/10 blur-[120px] rounded-full pointer-events-none"
      />
      <motion.div 
         animate={{ y: [0, 50, 0], x: [0, -40, 0], opacity: [0.3, 0.6, 0.3] }}
         transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
         className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-elecPurple/15 blur-[150px] rounded-full pointer-events-none"
      />

      {/* Main Glassmorphism Login Card */}
      <motion.div 
        initial={{ opacity: 0, y: 40, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} 
        className="relative z-10 w-full max-w-md p-8 sm:p-12 glass-panel rounded-[2rem] mx-4 shadow-[0_0_50px_rgba(0,240,255,0.08)] bg-darkBg/60 backdrop-blur-2xl border-t border-l border-white/10 border-r border-b border-glowCyan/20 overflow-hidden"
      >
        <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-glowCyan to-transparent opacity-50 z-20"></div>

        <div className="text-center mb-10 relative z-20">
          <motion.div 
             initial={{ scale: 0, rotate: -90 }}
             animate={{ scale: 1, rotate: 0 }}
             transition={{ type: "spring", stiffness: 120, delay: 0.2, duration: 1.2 }}
             className="w-20 h-20 mx-auto mb-6 relative flex items-center justify-center bg-black/40 rounded-full border border-white/5 shadow-[inset_0_0_20px_rgba(0,240,255,0.1)]"
          >
             <div className="absolute inset-0 border-[1.5px] border-glowCyan/40 rounded-full animate-[spin_5s_linear_infinite]"></div>
             <div className="absolute inset-[-8px] border border-t-[2px] border-elecPurple/20 rounded-full border-t-elecPurple/70 animate-[spin_4s_linear_infinite_reverse]"></div>
             <div className="text-3xl drop-shadow-[0_0_15px_rgba(0,240,255,1)]">⚡</div>
          </motion.div>
          <h2 className="text-3xl font-black text-white tracking-widest uppercase mb-2 glow-text">
            {isRegistering ? "Register Node" : "Welcome Back"}
          </h2>
          <p className="text-glowCyan/60 text-xs tracking-[0.25em] uppercase font-mono mt-2 flex items-center justify-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-glowCyan shadow-[0_0_8px_#00F0FF] animate-pulse"></span>
            {isRegistering ? "Create Operator Profile" : "Access EV.AI Core"}
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6 relative z-20">
          {/* Email Input */}
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-gray-500 group-focus-within:text-glowCyan transition-colors">
              <User size={18} />
            </div>
            <input 
              type="text" 
              placeholder="OPERATOR ID / EMAIL" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-2xl py-4 pl-14 pr-4 text-white placeholder-gray-600 focus:outline-none focus:border-glowCyan/60 focus:bg-glowCyan/5 transition-all font-mono text-[13px] tracking-wider shadow-[inset_0_2px_10px_rgba(0,0,0,0.5)]"
            />
          </div>

          {isRegistering && (
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-gray-500 group-focus-within:text-glowCyan transition-colors">
                <User size={18} />
              </div>
              <input 
                type="text" 
                placeholder="OPERATOR NAME" 
                className="w-full bg-black/40 border border-white/10 rounded-2xl py-4 pl-14 pr-4 text-white placeholder-gray-600 focus:outline-none focus:border-glowCyan/60 focus:bg-glowCyan/5 transition-all font-mono text-[13px] tracking-wider shadow-[inset_0_2px_10px_rgba(0,0,0,0.5)]"
              />
            </div>
          )}

          {/* Password Input */}
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-gray-500 group-focus-within:text-glowCyan transition-colors">
              <Lock size={18} />
            </div>
            <input 
              type={showPassword ? "text" : "password"} 
              placeholder="FIRMWARE PASSCODE" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-2xl py-4 pl-14 pr-12 text-white placeholder-gray-600 focus:outline-none focus:border-glowCyan/60 focus:bg-glowCyan/5 transition-all font-mono text-[13px] tracking-wider shadow-[inset_0_2px_10px_rgba(0,0,0,0.5)]"
            />
            <button 
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-5 flex items-center text-gray-500 hover:text-glowCyan transition-colors outline-none"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {/* Error Message */}
          <AnimatePresence>
            {status === 'error' && (
              <motion.div 
                initial={{ opacity: 0, height: 0, scale: 0.9 }}
                animate={{ opacity: 1, height: 'auto', scale: 1 }}
                exit={{ opacity: 0, height: 0, scale: 0.9 }}
                className="text-red-400 text-xs font-mono tracking-widest text-center py-1 bg-red-500/10 border border-red-500/20 rounded-lg"
              >
                 <span className="animate-pulse shadow-red-500/50 drop-shadow-md">⚠ AUTHENTICATION FAILED</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Primary Action Button */}
          <div className="pt-4">
             <motion.button 
               whileHover={{ scale: status === 'loading' ? 1 : 1.02 }}
               whileTap={{ scale: status === 'loading' ? 1 : 0.98 }}
               disabled={status === 'loading' || status === 'success'}
               className={`w-full py-4 rounded-2xl font-black tracking-widest uppercase flex items-center justify-center gap-3 transition-all duration-300 relative overflow-hidden group border ${
                 status === 'success' 
                   ? 'bg-green-500 border-green-400 text-black shadow-[0_0_30px_rgba(34,197,94,0.6)]'
                   : status === 'loading'
                     ? 'bg-glowCyan/20 border-glowCyan/40 text-glowCyan cursor-not-allowed shadow-[0_0_20px_rgba(0,240,255,0.2)]'
                     : 'bg-transparent border-glowCyan/50 text-glowCyan hover:bg-glowCyan hover:text-black hover:border-glowCyan hover:shadow-[0_0_30px_rgba(0,240,255,0.6)]'
               }`}
             >
               {status !== 'loading' && status !== 'success' && (
                 <div className="absolute inset-0 bg-gradient-to-r from-glowCyan/0 via-glowCyan/20 to-glowCyan/0 -translate-x-full group-hover:animate-shimmer"></div>
               )}

               {status === 'loading' ? (
                 <>
                   <div className="w-5 h-5 border-2 border-glowCyan border-t-transparent rounded-full animate-spin"></div>
                   <span className="animate-pulse">Authorizing...</span>
                 </>
               ) : status === 'success' ? (
                 <span className="animate-pulse flex items-center gap-2">{isRegistering ? 'NODE REGISTERED' : 'ACCESS GRANTED'} <Lock size={16} /></span>
               ) : (
                 <>{isRegistering ? 'REGISTER' : 'INITIALIZE'} <ChevronRight size={18} className="transform group-hover:translate-x-1 transition-transform" /></>
               )}
             </motion.button>
          </div>

          <div className="flex justify-between items-center text-[10px] text-gray-500 tracking-widest font-mono pt-6 border-t border-white/5">
             <button type="button" className="hover:text-glowCyan transition-colors">FORGOT CODE?</button>
             <button 
                type="button" 
                onClick={() => setIsRegistering(!isRegistering)}
                className="text-elecPurple hover:text-glowCyan transition-colors"
             >
                {isRegistering ? "BACK TO LOGIN" : "REGISTER NODE"}
             </button>
          </div>
        </form>

        <div className="absolute -bottom-12 left-0 w-full text-center">
           <AnimatePresence mode="wait">
              <motion.div
                 key={msgIndex}
                 initial={{ opacity: 0, y: 5 }}
                 animate={{ opacity: 1, y: 0 }}
                 exit={{ opacity: 0, y: -5 }}
                 transition={{ duration: 0.4 }}
                 className="text-[10px] font-mono text-glowCyan/40 tracking-[0.3em] uppercase"
              >
                 {systemMessages[msgIndex]}
              </motion.div>
           </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
