import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Shield, AlertTriangle, Activity, 
  MessageSquare, Terminal, RefreshCw,
  Zap, Eye, Radar
} from 'lucide-react';

interface SituationMonitorProps {
  token: string;
}

interface SituationStatus {
  defcon: number;
  summary: string;
  timestamp: number;
  activeSignals: number;
}

interface Geotarget {
  id: string;
  label: string;
  category: string;
  risk: number;
  lat: number;
  lng: number;
  snippet: string;
  timestamp: number;
}

export default function SituationMonitor({ token }: SituationMonitorProps) {
  const [status, setStatus] = useState<SituationStatus | null>(null);
  const [targets, setTargets] = useState<Geotarget[]>([]);
  const [loading, setLoading] = useState(true);
  const [sweepAngle, setSweepAngle] = useState(0);
  const [activeTargetId, setActiveTargetId] = useState<string | null>(null);

  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/intel/status', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setStatus(data.data);
      }
    } catch (err) {
      console.error("Status check failed", err);
    }
  };

  const fetchTargets = async () => {
    try {
      const res = await fetch('/api/intel/geotargets', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setTargets(data.data);
      }
    } catch (err) {
      console.error("Targets check failed", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    fetchTargets();
    const statusInterval = setInterval(fetchStatus, 30000);
    const targetsInterval = setInterval(fetchTargets, 10000);
    
    // Smooth angle update for detection logic
    const angleInterval = setInterval(() => {
      const now = Date.now();
      const angle = (now / 100) % 360; // 10s rotation
      setSweepAngle(angle);
    }, 50);

    return () => {
      clearInterval(statusInterval);
      clearInterval(targetsInterval);
      clearInterval(angleInterval);
    };
  }, []);

  const getDefconColor = (level: number) => {
    switch (level) {
      case 1: return 'text-bear shadow-[0_0_20px_var(--color-bear)]';
      case 2: return 'text-orange-500 shadow-[0_0_20px_rgba(249,115,22,0.5)]';
      case 3: return 'text-gold shadow-[0_0_20px_var(--color-gold)]';
      case 4: return 'text-blue-400 shadow-[0_0_20px_rgba(96,165,250,0.5)]';
      default: return 'text-bull shadow-[0_0_20px_var(--color-bull)]';
    }
  };

  return (
    <div className="h-full flex flex-col gap-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* DEFCON Indicator */}
        <div className="card-quant p-8 flex flex-col items-center justify-center relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-1 bg-white/5 overflow-hidden">
             <motion.div 
               animate={{ x: ['-100%', '100%'] }} 
               transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
               className="w-1/2 h-full bg-gold/50"
             />
          </div>
          <span className="text-[10px] text-neu font-bold uppercase tracking-[0.3em] mb-6">Strategic Alert Level</span>
          <div className="relative">
            <Radar className={`w-24 h-24 opacity-10 absolute inset-0 animate-ping ${status ? getDefconColor(status.defcon).split(' ')[0] : 'text-gold'}`} />
            <div className={`text-7xl font-serif tracking-tighter transition-all duration-500 ${status ? getDefconColor(status.defcon) : 'text-gold'}`}>
              {status ? `0${status.defcon}` : '--'}
            </div>
          </div>
          <div className="mt-6 flex flex-col items-center">
            <span className="text-xs font-bold text-white tracking-widest uppercase">
              {status?.defcon === 1 ? 'CRITICAL CRISIS' : 
               status?.defcon === 2 ? 'ELEVATED ALERT' :
               status?.defcon === 3 ? 'MONITORING' :
               status?.defcon === 4 ? 'STABLE' : 'ROUTINE'}
            </span>
            <div className="flex gap-1 mt-3">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className={`w-6 h-1 rounded-full transition-all ${status && i >= status.defcon ? getDefconColor(status.defcon).split(' ')[0] + ' bg-current' : 'bg-white/5'}`} />
              ))}
            </div>
          </div>
        </div>

        {/* Narrative Summary */}
        <div className="md:col-span-2 card-quant p-8 relative overflow-hidden">
           <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-gold animate-pulse shadow-[0_0_10px_var(--color-gold)]" />
                <span className="text-[10px] text-neu font-bold uppercase tracking-[0.3em]">Live Situation Briefing</span>
              </div>
              <div className="flex items-center gap-2">
                 <RefreshCw className={`w-3 h-3 text-neu ${loading ? 'animate-spin' : ''}`} />
                 <span className="text-[8px] text-neu/50 uppercase tracking-widest font-mono">Last Sync: {status ? new Date(status.timestamp).toLocaleTimeString() : '---'}</span>
              </div>
           </div>
           
           <div className="relative min-h-[100px] flex items-center">
              <AnimatePresence mode="wait">
                <motion.div 
                  key={status?.summary}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="font-mono text-lg text-white leading-relaxed tracking-tight"
                >
                  <span className="text-gold mr-2">{'>'}</span>
                  {status?.summary || "Analyzing current signal streams for anomalies..."}
                </motion.div>
              </AnimatePresence>
           </div>

           <div className="mt-8 flex gap-8 border-t border-white/5 pt-6">
              <div className="flex flex-col">
                <span className="text-[9px] text-neu font-bold uppercase tracking-widest mb-1">Signal Density</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-bold text-white">{status?.activeSignals || 0}</span>
                  <span className="text-[9px] text-neu uppercase">Fragments / Hour</span>
                </div>
              </div>
              <div className="flex flex-col">
                <span className="text-[9px] text-neu font-bold uppercase tracking-widest mb-1">System Status</span>
                <span className="text-[10px] text-bull font-bold uppercase tracking-widest flex items-center gap-2">
                  <Shield className="w-3 h-3" /> Encrypted Link Active
                </span>
              </div>
           </div>
        </div>
      </div>

      {/* Signal pulse board (Global Geospatial Radar) */}
      <div className="flex-1 flex gap-px bg-gold/10 overflow-hidden rounded-xl border border-gold/10">
        
        {/* Radar View */}
        <div className="flex-[3] relative overflow-hidden bg-bg-terminal group">
           
           {/* Background Grid & Map */}
           <div className="absolute inset-0">
              <WorldMap sweepAngle={sweepAngle} targets={targets} onTargetDetect={setActiveTargetId} />
           </div>
           
           {/* Coordinate Overlay */}
           <div className="absolute inset-0 pointer-events-none border border-gold/5 flex items-center justify-center">
              <div className="w-full h-px bg-gold/10 absolute top-1/2" />
              <div className="w-px h-full bg-gold/10 absolute left-1/2" />
              <div className="absolute top-4 left-4 font-mono text-[8px] text-gold/30">GPS_SURVEILLANCE_ACTIVE // NODE: ALPHA-01</div>
              <div className="absolute bottom-4 right-4 font-mono text-[8px] text-gold/30">LAT: {((sweepAngle/360)*180 - 90).toFixed(4)} // LNG: {((sweepAngle/360)*360 - 180).toFixed(4)}</div>
           </div>

           {/* Moving Sonar Sweep */}
           <motion.div 
             animate={{ rotate: 360 }}
             transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
             className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1200px] h-[1200px] pointer-events-none"
             style={{ 
               background: 'conic-gradient(from 0deg, var(--color-gold) 0deg, transparent 45deg)',
               opacity: 0.15
             }}
           />
           
           {/* Scanning Line */}
           <motion.div 
             animate={{ rotate: 360 }}
             transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
             className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1200px] h-px bg-gold/40 shadow-[0_0_15px_var(--color-gold)] pointer-events-none"
             style={{ transformOrigin: 'center center' }}
           />

           {/* Target Data Readout Overlay */}
           <AnimatePresence>
             {activeTargetId && (
               <motion.div 
                 initial={{ opacity: 0, x: 20 }}
                 animate={{ opacity: 1, x: 0 }}
                 exit={{ opacity: 0, x: 20 }}
                 className="absolute top-8 right-8 w-64 bg-bg-3/90 backdrop-blur border border-gold/30 p-4 rounded-xl z-20 shadow-2xl"
               >
                 {targets.filter(t => t.id === activeTargetId).map(t => (
                   <div key={t.id} className="space-y-3">
                     <div className="flex justify-between items-start">
                       <span className="text-[10px] text-gold font-bold uppercase tracking-widest flex items-center gap-2">
                         <Zap className="w-3 h-3" /> Target Locked
                       </span>
                       <span className="text-[9px] text-neu font-mono uppercase">{t.category}</span>
                     </div>
                     <div className="text-sm font-bold text-white">@{t.label}</div>
                     <div className="text-[10px] text-neu leading-relaxed font-mono line-clamp-3 italic opacity-80">
                       "{t.snippet}"
                     </div>
                     <div className="pt-2 border-t border-white/5 flex justify-between items-center">
                       <div className="text-[9px] font-bold text-bull">CONFIDENCE: {t.risk}%</div>
                       <div className="text-[8px] text-neu/50">{new Date(t.timestamp).toLocaleTimeString()}</div>
                     </div>
                   </div>
                 ))}
               </motion.div>
             )}
           </AnimatePresence>

           <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="text-center z-10 opacity-30 group-hover:opacity-100 transition-opacity">
                 <span className="text-[10px] text-gold font-bold uppercase tracking-[0.5em] mb-2 block">AlphaWindow Intelligence Core</span>
                 <div className="flex items-center gap-6 justify-center">
                    <div className="flex flex-col items-center">
                      <Zap className="w-4 h-4 text-gold mb-1" />
                      <span className="text-[7px] text-neu font-bold uppercase">Signal Ingest</span>
                    </div>
                    <div className="w-px h-6 bg-gold/20" />
                    <div className="flex flex-col items-center">
                      <Eye className="w-4 h-4 text-gold mb-1" />
                      <span className="text-[7px] text-neu font-bold uppercase">AI Surveillance</span>
                    </div>
                    <div className="w-px h-6 bg-gold/20" />
                    <div className="flex flex-col items-center">
                      <Terminal className="w-4 h-4 text-gold mb-1" />
                      <span className="text-[7px] text-neu font-bold uppercase">Command Logic</span>
                    </div>
                 </div>
              </div>
           </div>
        </div>

        {/* Acquired Signals Sidebar */}
        <div className="flex-1 bg-bg-2 border-l border-gold/10 flex flex-col min-w-0">
           <div className="p-4 border-b border-white/5 bg-bg-3">
             <span className="text-[9px] text-gold font-bold uppercase tracking-widest">Acquired Signals</span>
           </div>
           <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-2">
             {targets.map(t => (
               <div key={t.id} className={`p-2 rounded border border-white/5 transition-all ${activeTargetId === t.id ? 'bg-gold/10 border-gold/30' : 'bg-white/5'}`}>
                 <div className="flex justify-between items-center mb-1">
                   <div className="text-[9px] font-bold text-white uppercase truncate pr-2">@{t.label}</div>
                   <div className="text-[8px] text-neu/50">{new Date(t.timestamp).toLocaleTimeString([], { hour12: false })}</div>
                 </div>
                 <div className="text-[8px] text-neu line-clamp-1 opacity-60">
                   {t.snippet}
                 </div>
               </div>
             ))}
           </div>
        </div>

      </div>
    </div>
  );
}

function WorldMap({ sweepAngle, targets, onTargetDetect }: { sweepAngle: number, targets: Geotarget[], onTargetDetect: (id: string | null) => void }) {
  // Simple World Map projection (Spherical to Cartesian for SVG)
  const latLngToXY = (lat: number, lng: number) => {
    const x = ((lng + 180) / 360) * 100;
    const y = ((90 - lat) / 180) * 100;
    return { x, y };
  };

  // Continent Paths (Simplified for aesthetic)
  const continents = [
    // NA
    "M20,25 L35,25 L40,40 L30,50 L20,45 Z",
    // SA
    "M30,55 L40,55 L45,75 L35,85 L25,75 Z",
    // Eurasia
    "M45,20 L85,20 L90,45 L70,55 L55,50 Z",
    // Africa
    "M45,55 L65,55 L70,80 L55,85 L45,75 Z",
    // Australia
    "M80,70 L90,70 L95,85 L85,90 Z"
  ];

  useEffect(() => {
    // Check for detection
    const detected = targets.find(t => {
      const { x, y } = latLngToXY(t.lat, t.lng);
      // Calculate angle of target relative to center (50, 50)
      const dx = x - 50;
      const dy = y - 50;
      let angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
      if (angle < 0) angle += 360;
      
      const diff = Math.abs(angle - sweepAngle);
      return diff < 5 || diff > 355; // Detection range
    });

    if (detected) onTargetDetect(detected.id);
  }, [sweepAngle, targets, onTargetDetect]);

  return (
    <div className="w-full h-full relative">
      <svg className="w-full h-full opacity-40" viewBox="0 0 100 100" preserveAspectRatio="none">
        {/* Lat/Lng Grid */}
        {[10, 20, 30, 40, 50, 60, 70, 80, 90].map(i => (
          <React.Fragment key={i}>
            <line x1="0" y1={i} x2="100" y2={i} stroke="var(--color-gold)" strokeWidth="0.05" strokeOpacity="0.1" />
            <line x1={i} y1="0" x2={i} y2="100" stroke="var(--color-gold)" strokeWidth="0.05" strokeOpacity="0.1" />
          </React.Fragment>
        ))}
        
        {/* Continents */}
        {continents.map((d, i) => (
          <path key={i} d={d} fill="transparent" stroke="var(--color-gold)" strokeWidth="0.2" strokeOpacity="0.3" />
        ))}

        {/* Targets */}
        {targets.map(t => {
          const { x, y } = latLngToXY(t.lat, t.lng);
          const dx = x - 50;
          const dy = y - 50;
          let angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
          if (angle < 0) angle += 360;
          
          const isDetected = Math.abs(angle - sweepAngle) < 15 || Math.abs(angle - sweepAngle) > 345;

          return (
            <GeotargetPoint 
              key={t.id} 
              x={x} 
              y={y} 
              isDetected={isDetected} 
              risk={t.risk} 
            />
          );
        })}
      </svg>
    </div>
  );
}

function GeotargetPoint({ x, y, isDetected, risk }: { x: number, y: number, isDetected: boolean, risk: number }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Background persistence */}
      <circle r="0.8" fill="var(--color-gold)" fillOpacity="0.1" />
      
      {/* Active pulse when detected */}
      {isDetected && (
        <React.Fragment>
          <motion.circle 
            initial={{ r: 0, opacity: 0.5 }}
            animate={{ r: 2.5, opacity: 0 }}
            transition={{ duration: 1 }}
            fill="var(--color-gold)"
          />
          <circle r="1" fill="var(--color-gold)" shadow-lg="true">
             <animate attributeName="opacity" values="1;0.5;1" dur="2s" repeatCount="indefinite" />
          </circle>
          <motion.path 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            d="M-2,-2 L2,2 M2,-2 L-2,2" 
            stroke="var(--color-gold)" 
            strokeWidth="0.2" 
          />
        </React.Fragment>
      )}

      {/* Risk Indicator */}
      <circle 
        r="0.4" 
        fill={risk > 80 ? 'var(--color-bear)' : risk > 50 ? 'var(--color-gold)' : 'var(--color-bull)'} 
        opacity={isDetected ? 1 : 0.4}
      />
    </g>
  );
}
