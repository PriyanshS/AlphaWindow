import React, { useState, useEffect } from 'react';
import { 
  ResponsiveContainer, AreaChart, Area, 
  XAxis, YAxis, Tooltip, RadarChart, 
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, 
  Radar, BarChart, Bar, Cell
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart3, TrendingUp, Cpu, Zap, Activity, 
  Sparkles, History, RefreshCcw, MessageSquare, 
  Clock, ShieldAlert, ChevronRight, Bot
} from 'lucide-react';

interface AnalyticsViewProps {
  token: string;
}

export default function AnalyticsView({ token }: AnalyticsViewProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<any[]>([]);
  const [activeInsight, setActiveInsight] = useState<any>(null);
  const [generating, setGenerating] = useState(false);

  const fetchAnalytics = async () => {
    try {
      const res = await fetch('/api/stats/aggregates', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const resData = await res.json();
      if (resData.success) {
        setData(resData.data);
      }
    } catch (err) {
      console.error("Analytics fetch failed", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await fetch('/api/intel/insights/history', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const resData = await res.json();
      if (resData.success) {
        setHistory(resData.data);
        if (resData.data.length > 0 && !activeInsight) {
          setActiveInsight(resData.data[0]);
        }
      }
    } catch (err) {
      console.error("History fetch failed", err);
    }
  };

  const generateInsight = async () => {
    setGenerating(true);
    try {
      const res = await fetch('/api/intel/insights/generate', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const resData = await res.json();
      if (resData.success) {
        setActiveInsight(resData.data);
        fetchHistory(); // Refresh history log
      }
    } catch (err) {
      console.error("Insight generation failed", err);
    } finally {
      setGenerating(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
    fetchHistory();
    const interval = setInterval(fetchAnalytics, 60000); // 1-minute sync
    return () => clearInterval(interval);
  }, []);

  if (loading || !data) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Activity className="w-8 h-8 text-gold animate-pulse" />
          <span className="text-[10px] text-neu font-bold tracking-[0.3em] uppercase">Aggregating Tactical Data...</span>
        </div>
      </div>
    );
  }

  // Moment data transformation
  const momentumData = data.momentum.map((m: any) => ({
    time: new Date(m.time).toLocaleTimeString([], { hour: '2-digit' }),
    count: parseInt(m.count)
  }));

  const confidenceData = data.confidence.map((c: any) => ({
    subject: c.category,
    A: parseFloat(c.avg_confidence || c.avg_conf || 0),
    fullMark: 100
  }));

  const correlationData = data.correlations.map((c: any) => ({
    name: c.entity,
    value: parseInt(c.value)
  }));

  return (
    <div className="h-full flex flex-col gap-6 pb-12 overflow-y-auto custom-scrollbar pr-4">
      
      {/* Top Banner: Strategic Outlook */}
      <div className="card-quant border-t-2 border-t-gold bg-gradient-to-br from-gold/5 to-transparent p-6 relative overflow-hidden shrink-0">
        <div className="absolute top-0 right-0 p-8 opacity-5">
           <Sparkles className="w-32 h-32 text-gold" />
        </div>
        
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-6">
            <div className="w-14 h-14 rounded-2xl bg-gold/10 border border-gold/20 flex items-center justify-center relative">
               <div className="absolute inset-0 bg-gold/20 blur-xl rounded-full scale-50 animate-pulse" />
               <BotIcon active={generating} />
            </div>
            <div>
              <div className="flex items-center gap-3 mb-1">
                <span className="text-[10px] text-gold font-bold uppercase tracking-[0.3em]">AI Strategic Assessment</span>
                <span className="px-1.5 py-0.5 bg-gold/10 text-gold text-[8px] border border-gold/20 rounded-full font-bold">LIVE_INTERPRETATION</span>
              </div>
              <AnimatePresence mode="wait">
                <motion.h3 
                  key={activeInsight?.id || 'idle'}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-lg font-serif text-white tracking-wide max-w-3xl leading-relaxed"
                >
                  {generating ? (
                    <span className="animate-pulse text-neu">PROCESSING TACTICAL SIGNALS...</span>
                  ) : activeInsight?.insight || "SYSTEM READY. RUN ANALYSIS TO GENERATE STRATEGIC OUTLOOK."}
                </motion.h3>
              </AnimatePresence>
            </div>
          </div>
          
          <button 
            onClick={generateInsight}
            disabled={generating}
            className="flex items-center gap-3 px-6 py-3 bg-gold text-black rounded-xl font-bold text-[10px] tracking-[0.2em] hover:bg-white transition-all disabled:opacity-50 disabled:grayscale uppercase"
          >
            <RefreshCcw className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} />
            Run Strategic Analysis
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Intelligence Momentum */}
          <div className="card-quant p-6 flex flex-col h-[350px]">
            <div className="flex items-center justify-between mb-8">
               <div className="flex items-center gap-3">
                 <TrendingUp className="w-4 h-4 text-bull" />
                 <span className="text-[10px] text-neu font-bold uppercase tracking-[0.2em]">Intelligence Momentum (24h)</span>
               </div>
            </div>
            <div className="flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={momentumData}>
                  <defs>
                    <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-gold)" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="var(--color-gold)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="time" stroke="rgba(255,255,255,0.1)" fontSize={9} tick={{fill: '#888'}} />
                  <YAxis stroke="rgba(255,255,255,0.1)" fontSize={9} tick={{fill: '#888'}} />
                  <Tooltip contentStyle={{ backgroundColor: '#0a0a0a', border: '1px solid rgba(197,160,89,0.2)', fontSize: '10px' }} itemStyle={{ color: 'var(--color-gold)' }} />
                  <Area type="monotone" dataKey="count" stroke="var(--color-gold)" fillOpacity={1} fill="url(#colorCount)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Confidence Distribution Radar */}
          <div className="card-quant p-6 flex flex-col h-[350px]">
            <div className="flex items-center justify-between mb-8">
               <div className="flex items-center gap-3">
                 <Cpu className="w-4 h-4 text-gold" />
                 <span className="text-[10px] text-neu font-bold uppercase tracking-[0.2em]">Sector Confidence Radar</span>
               </div>
            </div>
            <div className="flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={confidenceData}>
                  <PolarGrid stroke="rgba(255,255,255,0.05)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#888', fontSize: 9 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                <Radar 
                  name="Confidence" 
                  dataKey="A" 
                  stroke="#C5A059" 
                  fill="#C5A059" 
                  fillOpacity={0.4} 
                />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Entity Density (Bar) */}
          <div className="card-quant p-6 flex flex-col h-[350px]">
            <div className="flex items-center justify-between mb-8">
               <div className="flex items-center gap-3">
                 <BarChart3 className="w-4 h-4 text-gold" />
                 <span className="text-[10px] text-neu font-bold uppercase tracking-[0.2em]">Entity Signal Density</span>
               </div>
            </div>
            <div className="flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={correlationData} layout="vertical">
                  <XAxis type="number" hide />
                  <YAxis dataKey="name" type="category" stroke="rgba(255,255,255,0.1)" fontSize={9} tick={{fill: '#888'}} width={80} />
                  <Tooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} contentStyle={{ backgroundColor: '#0a0a0a', border: '1px solid rgba(197,160,89,0.2)', fontSize: '10px' }} />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                    {correlationData.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={index === 0 ? 'var(--color-gold)' : 'rgba(197,160,89,0.3)'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Metric Grid */}
          <div className="card-quant p-6 grid grid-cols-2 gap-4 h-[350px]">
            <MetricBox icon={<Zap className="w-4 h-4" />} label="Avg Confidence" value={`${Math.round(confidenceData.reduce((a: any, b: any) => a + b.A, 0) / (confidenceData.length || 1))}%`} />
            <MetricBox icon={<Activity className="w-4 h-4" />} label="Signal Velocity" value="8.4/m" color="bull" />
            <div className="col-span-2 bg-bg-3 border border-white/5 rounded-xl p-4 flex flex-col justify-center">
               <span className="text-[10px] text-neu uppercase tracking-widest mb-2 flex items-center gap-2">
                 <div className="w-1.5 h-1.5 rounded-full bg-bull animate-pulse" /> Signal Freshness Status
               </span>
               <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: '85%' }} className="h-full bg-bull" />
               </div>
               <span className="text-[9px] text-neu/50 mt-2 uppercase">85% of active dataset is less than 4 hours old</span>
            </div>
          </div>
        </div>

        {/* Intelligence Journal Timeline */}
        <div className="xl:col-span-1 space-y-6">
          <div className="card-quant p-6 flex flex-col h-full min-h-[500px]">
            <div className="flex items-center justify-between mb-8 pb-4 border-b border-white/5">
               <div className="flex items-center gap-3">
                 <History className="w-4 h-4 text-neu" />
                 <span className="text-[10px] text-neu font-bold uppercase tracking-[0.2em]">Intelligence Journal</span>
               </div>
               <span className="text-[9px] text-neu/30 font-mono tracking-widest">{history.length} ENTRIES</span>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-8 pr-2">
              {history.map((entry) => (
                <div key={entry.id} className="relative pl-6 border-l border-white/10 group">
                  <div className="absolute -left-1.5 top-0 w-3 h-3 rounded-full bg-bg-1 border-2 border-white/10 group-hover:border-gold transition-colors" />
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="w-3 h-3 text-neu/40" />
                      <span className="text-[9px] text-neu/60 font-mono">
                        {new Date(entry.createdAt).toLocaleString(undefined, { hour: '2-digit', minute: '2-digit', month: 'short', day: '2-digit' })}
                      </span>
                    </div>
                    <span className="text-[8px] bg-white/5 px-2 py-0.5 rounded border border-white/5 text-neu uppercase font-bold tracking-tighter">
                      {entry.top_sector}
                    </span>
                  </div>
                  <p className="text-[11px] text-white/80 leading-relaxed font-sans italic group-hover:text-white transition-colors">
                    "{entry.insight}"
                  </p>
                </div>
              ))}
              {history.length === 0 && (
                <div className="py-24 text-center">
                  <MessageSquare className="w-8 h-8 text-white/5 mx-auto mb-4" />
                  <p className="text-[10px] text-neu/50 uppercase tracking-widest">Journal Empty. Archiving begins on first tactical sweep.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricBox({ icon, label, value, color = 'gold' }: { icon: any, label: string, value: string, color?: 'gold' | 'bull' | 'bear' }) {
  const colorHash: any = { gold: 'text-gold', bull: 'text-bull', bear: 'text-bear' };
  return (
    <div className="bg-bg-3 border border-white/5 rounded-xl p-4 flex flex-col justify-between group hover:border-gold/20 transition-all">
       <div className="text-neu/40 group-hover:text-gold transition-colors">{icon}</div>
       <div>
         <div className="text-[9px] text-neu font-bold uppercase tracking-widest mb-1">{label}</div>
         <div className={`text-xl font-bold ${colorHash[color]}`}>{value}</div>
       </div>
    </div>
  );
}

function BotIcon({ active }: { active: boolean }) {
  return (
    <div className={`relative ${active ? 'animate-bounce' : ''}`}>
       <Sparkles className={`w-6 h-6 ${active ? 'text-white' : 'text-gold'} transition-colors relative z-10`} />
    </div>
  );
}
