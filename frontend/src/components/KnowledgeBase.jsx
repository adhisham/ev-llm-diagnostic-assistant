import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, BookOpen, AlertTriangle, Zap, Shield, Cpu, Radio, Battery, ChevronDown, ChevronUp } from 'lucide-react';

const DTC_CODES = [
  // BMS
  { id: 'BMS_001', prefix: 'BMS', system: 'Battery Management', severity: 'critical', title: 'Cell Capacity Mismatch — Replace Battery Pack', source: 'OEM Service Manual v15', page: 112, cause: 'BMS_001 triggers when the cell capacity mismatch exceeds the allowable threshold, indicating one or more cells have degraded significantly compared to the rest of the pack.', steps: ['Perform a full charge/discharge cycle to recalibrate BMS SoC estimation.', 'Read individual cell voltages using the diagnostic tool.', 'If voltage delta >50 mV at rest, replace affected battery module or entire pack.'] },
  { id: 'BMS_002', prefix: 'BMS', system: 'Battery Management', severity: 'warning', title: 'BMS Isolation Fault — Check HV Harnesses', source: 'OEM Service Manual v15', page: 114, cause: 'BMS_002 indicates an isolation fault often caused by coolant leaks inside the battery pack or damaged HV harness insulation.', steps: ['Isolate the HV system using the manual service disconnect.', 'Test isolation resistance of the HV harnesses.', 'Inspect the battery pack enclosure for physical damage or coolant ingress.'] },
  // CHG
  { id: 'CHG_001', prefix: 'CHG', system: 'Charging', severity: 'warning', title: 'OBC Over-Temperature — Derating AC Charge Power', source: 'OEM Service Manual v15', page: 201, cause: 'CHG_001 triggers when the On-Board Charger (OBC) internal temperature exceeds safe operating limits, leading to a reduction in charging power.', steps: ['Check OBC coolant loop for blockages or low flow rate.', 'Verify the auxiliary coolant pump is operating correctly.', 'Inspect the thermal interface material on the OBC casing.'] },
  { id: 'CHG_002', prefix: 'CHG', system: 'Charging', severity: 'warning', title: 'Pilot Signal Fault — AC Charging Session Aborted', source: 'OEM Service Manual v15', page: 205, cause: 'CHG_002 occurs when the Control Pilot (CP) signal from the EVSE is lost or out of spec, causing the OBC to abort the AC charging session.', steps: ['Inspect the vehicle charge port pins for dirt or corrosion.', 'Try a different AC charging station or EVSE.', 'Check the wiring harness between the charge port and the OBC.'] },
  // MOT
  { id: 'MOT_001', prefix: 'MOT', system: 'Motor', severity: 'warning', title: 'Motor Position Sensor Circuit Range/Performance', source: 'OEM Service Manual v15', page: 310, cause: 'MOT_001 indicates the resolver or position sensor signal is outside the expected range, due to electrical noise, poor connection, or sensor failure.', steps: ['Check the resolver wiring harness for continuity and shielding integrity.', 'Clean the connector contacts at the motor and inverter.', 'Perform a resolver offset calibration procedure.'] },
  { id: 'MOT_002', prefix: 'MOT', system: 'Motor', severity: 'critical', title: 'Motor Stator Over-Temperature — Limiting Torque', source: 'OEM Service Manual v15', page: 315, cause: 'MOT_002 triggers when the motor stator temperature exceeds the safe threshold, causing the VCU to derate torque output to prevent permanent demagnetization.', steps: ['Check the motor coolant flow rate and temperature.', 'Inspect the radiator and cooling fans for blockages.', 'Verify the accuracy of the stator temperature sensor resistance.'] },
  // CAN
  { id: 'CAN_001', prefix: 'CAN', system: 'Communications', severity: 'critical', title: 'Lost Communication with Vehicle Control Unit (VCU)', source: 'OEM Service Manual v15', page: 405, cause: 'CAN_001 occurs when a node on the CAN bus fails to receive expected messages from the VCU within the timeout period.', steps: ['Check the 12V power supply and ground to the VCU.', 'Verify CAN bus termination resistance (60 Ω).', 'Inspect the CAN harness for shorts or open circuits.'] },
  { id: 'CAN_002', prefix: 'CAN', system: 'Communications', severity: 'warning', title: 'CAN Bus Off Error — Multiple Nodes Failing', source: 'OEM Service Manual v15', page: 410, cause: 'CAN_002 indicates a severe physical layer fault on the CAN bus, causing nodes to go into a Bus-Off state to prevent network disruption.', steps: ['Disconnect nodes one by one to identify the faulty device.', 'Look for shorts to ground, power, or between CAN-H and CAN-L.', 'Check for water ingress in main harness connectors.'] },
  // SAF
  { id: 'SAF_001', prefix: 'SAF', system: 'Safety', severity: 'critical', title: 'Crash Sensor Triggered — High Voltage Cutoff Activated', source: 'OEM Service Manual v15', page: 501, cause: 'SAF_001 is logged when the airbag control module detects a significant impact and commands the BMS to immediately open the HV contactors.', steps: ['Perform a thorough physical inspection of vehicle structure and HV components.', 'The HV system cannot be reactivated until cleared via the OEM diagnostic tool.', 'Verify the integrity of the pyrotechnic fuse if equipped.'] },
  { id: 'SAF_002', prefix: 'SAF', system: 'Safety', severity: 'critical', title: 'High Voltage Isolation Fault — Immediate Service Required', source: 'OEM Service Manual v15', page: 505, cause: 'SAF_002 is a critical safety fault indicating a breakdown in electrical insulation between the high voltage system and the vehicle chassis.', steps: ['DO NOT operate the vehicle. Wear appropriate HV PPE.', 'Use a megohmmeter to isolate the fault to a specific HV component.', 'Inspect HV cables for chafing or damage.'] },
  // INV
  { id: 'INV_001', prefix: 'INV', system: 'Inverter', severity: 'critical', title: 'Inverter Phase Overcurrent — Check IGBT Modules', source: 'OEM Service Manual v15', page: 601, cause: 'INV_001 triggers when the current sensor on one of the motor phases detects a current spike beyond the maximum rating of the IGBT modules.', steps: ['Check the motor windings for phase-to-phase or phase-to-ground shorts.', 'Inspect the inverter internal components if serviceable.', 'Replace the inverter if a hardware short is confirmed.'] },
  { id: 'INV_002', prefix: 'INV', system: 'Inverter', severity: 'warning', title: 'Inverter Cooling Flow Rate Low — Temperature Rising', source: 'OEM Service Manual v15', page: 605, cause: 'INV_002 occurs when the flow sensor in the inverter cooling loop detects insufficient coolant flow, which will quickly lead to inverter over-temperature.', steps: ['Check the auxiliary coolant pump operation and PWM duty cycle.', 'Bleed the cooling system to remove air pockets.', 'Inspect the coolant lines for kinks or restrictions.'] },
];

const PREFIX_META = {
  BMS: { label: 'Battery Mgmt', color: 'text-green-400 border-green-500/40 bg-green-500/10', dot: 'bg-green-400', icon: <Battery size={14} /> },
  CHG: { label: 'Charging',     color: 'text-yellow-400 border-yellow-400/40 bg-yellow-500/10', dot: 'bg-yellow-400', icon: <Zap size={14} /> },
  MOT: { label: 'Motor',        color: 'text-elecPurple border-purple-500/40 bg-purple-500/10',   dot: 'bg-purple-400', icon: <Cpu size={14} /> },
  CAN: { label: 'CAN Bus',      color: 'text-blue-400 border-blue-400/40 bg-blue-500/10',   dot: 'bg-blue-400',   icon: <Radio size={14} /> },
  SAF: { label: 'Safety',       color: 'text-red-400 border-red-500/40 bg-red-500/10',     dot: 'bg-red-400',    icon: <Shield size={14} /> },
  INV: { label: 'Inverter',     color: 'text-glowCyan border-glowCyan/40 bg-glowCyan/10',  dot: 'bg-glowCyan',   icon: <Zap size={14} /> },
};

function DtcCard({ dtc, index }) {
  const [expanded, setExpanded] = useState(false);
  const meta = PREFIX_META[dtc.prefix];
  const isCritical = dtc.severity === 'critical';

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, ease: 'easeOut' }}
      className={`glass-panel rounded-2xl border overflow-hidden ${isCritical ? 'border-red-500/20' : 'border-white/5'} shadow-[0_4px_20px_rgba(0,0,0,0.4)] group`}
    >
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full text-left px-6 py-5 flex items-start gap-4 hover:bg-white/[0.02] transition-colors duration-200"
      >
        {/* Severity dot */}
        <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${isCritical ? 'bg-red-500 shadow-[0_0_8px_rgba(248,113,113,0.8)] animate-pulse' : 'bg-yellow-400 shadow-[0_0_6px_rgba(250,204,21,0.6)]'}`} />

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-3 mb-2">
            <span className="font-mono text-xs font-bold tracking-widest text-white/90">{dtc.id}</span>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${meta.color}`}>
              {meta.icon} {meta.label}
            </span>
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${isCritical ? 'text-red-400 border-red-500/30 bg-red-500/10' : 'text-yellow-400 border-yellow-500/30 bg-yellow-500/10'}`}>
              {dtc.severity.toUpperCase()}
            </span>
          </div>
          <p className="text-sm text-gray-300 leading-snug font-medium">{dtc.title}</p>
          <p className="text-[10px] font-mono text-gray-600 mt-1">{dtc.source} · Page {dtc.page}</p>
        </div>

        <div className="text-gray-500 shrink-0 mt-1">
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="px-6 pb-6 border-t border-white/5 pt-5 space-y-5">
              <div>
                <p className="text-[9px] font-mono text-gray-500 uppercase tracking-widest mb-2">Root Cause</p>
                <p className="text-sm text-gray-300 leading-relaxed">{dtc.cause}</p>
              </div>
              <div>
                <p className="text-[9px] font-mono text-gray-500 uppercase tracking-widest mb-3">Remediation Steps</p>
                <ol className="space-y-2">
                  {dtc.steps.map((step, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-gray-300">
                      <span className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black ${meta.color} border`}>{i + 1}</span>
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
              {isCritical && (
                <div className="flex items-start gap-3 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-mono">
                  <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                  <span>CRITICAL SAFETY EVENT — Wear HV PPE and follow full isolation protocol before servicing.</span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function KnowledgeBase() {
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('ALL');

  const prefixes = ['ALL', 'BMS', 'CHG', 'MOT', 'CAN', 'SAF', 'INV'];

  const filtered = useMemo(() => {
    return DTC_CODES.filter(d => {
      const matchPrefix = activeFilter === 'ALL' || d.prefix === activeFilter;
      const q = query.toLowerCase();
      const matchSearch = !q || d.id.toLowerCase().includes(q) || d.title.toLowerCase().includes(q) || d.cause.toLowerCase().includes(q);
      return matchPrefix && matchSearch;
    });
  }, [query, activeFilter]);

  const criticalCount = DTC_CODES.filter(d => d.severity === 'critical').length;

  return (
    <div className="flex flex-col h-full w-full p-6 md:p-10 overflow-y-auto scrollbar-thin scrollbar-thumb-glowCyan/20 z-10 relative">

      {/* Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-white tracking-widest uppercase drop-shadow-[0_0_15px_rgba(255,255,255,0.4)] flex items-center gap-4">
            <BookOpen className="text-glowCyan drop-shadow-[0_0_10px_rgba(0,240,255,0.6)]" size={28} />
            Knowledge Base
          </h2>
          <p className="text-glowCyan/60 font-mono text-xs uppercase tracking-[0.2em] mt-2 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            {DTC_CODES.length} DTCs Indexed · {criticalCount} Critical Codes
          </p>
        </div>
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search code, keyword..."
            className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm font-mono text-white placeholder-gray-600 focus:outline-none focus:border-glowCyan/50 focus:shadow-[0_0_20px_rgba(0,240,255,0.1)] transition-all"
          />
        </div>
      </div>

      {/* Prefix Filter Tabs */}
      <div className="flex flex-wrap gap-2 mb-8">
        {prefixes.map(p => {
          const meta = p === 'ALL' ? null : PREFIX_META[p];
          const isActive = activeFilter === p;
          return (
            <button
              key={p}
              onClick={() => setActiveFilter(p)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-mono text-[11px] uppercase tracking-widest border transition-all duration-200 ${
                isActive
                  ? (meta ? `${meta.color} font-bold shadow-lg` : 'text-white bg-white/10 border-white/30 font-bold')
                  : 'text-gray-500 border-white/10 hover:text-white hover:border-white/20 bg-black/20'
              }`}
            >
              {meta && <span>{meta.icon}</span>}
              {p}
            </button>
          );
        })}
      </div>

      {/* DTC Cards */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center flex-1 text-gray-600 font-mono text-sm gap-4">
          <Search size={48} className="opacity-20" />
          <p>No DTCs match your search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filtered.map((dtc, i) => <DtcCard key={dtc.id} dtc={dtc} index={i} />)}
        </div>
      )}
    </div>
  );
}
