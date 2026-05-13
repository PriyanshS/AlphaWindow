import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, User, Terminal, ChevronRight, Loader2, ShieldCheck, Zap, Shield, Key } from 'lucide-react';

interface AuthProps {
  onLogin: (token: string, user: { id: number; username: string; role: string }) => void;
}

type AuthRole = 'commander' | 'operator';

export default function Auth({ onLogin }: AuthProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState<AuthRole>('operator');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [bypassCode, setBypassCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, role, bypassCode }),
      });

      const data = await res.json();

      if (data.success) {
        if (isLogin) {
          onLogin(data.token, data.user);
        } else {
          setIsLogin(true);
          setError(`Registration successful as ${data.user.role}. Please login.`);
        }
      } else {
        setError(data.error || 'Authentication failed');
      }
    } catch (err) {
      setError('Network error. Check connection.');
    } finally {
      setLoading(false);
    }
  };

  const isCommander = role === 'commander';
  const themeColor = isCommander ? 'gold' : 'bull';
  const portalName = isCommander ? 'O-5 COMMANDER PORTAL' : 'O-2 OPERATOR TERMINAL';

  return (
    <div className="min-h-screen bg-bg-terminal flex items-center justify-center p-6 relative overflow-hidden transition-colors duration-500">
      <div className="scanline" />
      
      {/* Dynamic Background Ambience */}
      <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] blur-[120px] pointer-events-none rounded-full transition-colors duration-700 ${
        isCommander ? 'bg-gold/5' : 'bg-bull/5'
      }`} />
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-[440px] relative z-10"
      >
        {/* Role Selector */}
        <div className="flex bg-bg-2 p-1 rounded-t-2xl border-x border-t border-white/5">
          <button 
            onClick={() => setRole('operator')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-[9px] font-mono font-bold tracking-widest transition-all ${
              !isCommander ? 'bg-bg-3 text-bull' : 'text-neu/40 hover:text-neu'
            }`}
          >
            <User className="w-3 h-3" /> [ O-2 OPERATOR ]
          </button>
          <button 
            onClick={() => setRole('commander')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-[9px] font-mono font-bold tracking-widest transition-all ${
              isCommander ? 'bg-bg-3 text-gold' : 'text-neu/40 hover:text-neu'
            }`}
          >
            <Shield className="w-3 h-3" /> [ O-5 COMMANDER ]
          </button>
        </div>

        <div className={`card-quant p-8 rounded-t-none border-t-0 transition-all duration-500 ${
          isCommander ? 'border-gold/30' : 'border-bull/30'
        }`}>
          <div className="flex justify-center mb-8">
            <div className={`w-16 h-16 rounded-2xl bg-bg-3 border flex items-center justify-center transition-all duration-500 ${
              isCommander ? 'border-gold/30 shadow-[0_0_20px_rgba(197,160,89,0.2)]' : 'border-bull/30 shadow-[0_0_20px_rgba(62,207,142,0.1)]'
            }`}>
              {isCommander ? (
                <Shield className="w-8 h-8 text-gold drop-shadow-[0_0_8px_rgba(197,160,89,0.5)]" />
              ) : (
                <Zap className="w-8 h-8 text-bull shadow-bull/20" />
              )}
            </div>
          </div>

          <div className="text-center mb-10">
            <h1 className="text-2xl font-serif text-white mb-2 tracking-tight">
              {isLogin ? 'Authentication Required' : 'Member Registration'}
            </h1>
            <p className={`font-mono text-[9px] uppercase tracking-[0.3em] font-bold ${
              isCommander ? 'text-gold' : 'text-bull'
            }`}>
              {portalName}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <AnimatePresence mode="wait">
              {error && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-bear/10 border border-bear/20 p-3 rounded-lg flex items-start gap-3"
                >
                  <ShieldCheck className="w-4 h-4 text-bear mt-0.5" />
                  <p className="text-bear text-[10px] font-mono leading-relaxed uppercase">{error}</p>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-2">
              <label className="block text-[9px] font-mono text-neu uppercase tracking-wider ml-1">Identity Tag</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <User className={`h-4 w-4 transition-colors ${!isCommander ? 'group-focus-within:text-bull' : 'group-focus-within:text-gold'}`} />
                </div>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-bg-3 border border-white/5 rounded-lg py-3 pl-11 pr-4 text-white font-mono text-sm focus:bg-bg-4 transition-all outline-none uppercase placeholder:text-neu/20"
                  placeholder="USERNAME"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-[9px] font-mono text-neu uppercase tracking-wider ml-1">Access Cipher</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Lock className={`h-4 w-4 transition-colors ${!isCommander ? 'group-focus-within:text-bull' : 'group-focus-within:text-gold'}`} />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-bg-3 border border-white/5 rounded-lg py-3 pl-11 pr-4 text-white font-mono text-sm focus:bg-bg-4 transition-all outline-none placeholder:text-neu/20"
                  placeholder="PASSWORD"
                  required
                />
              </div>
            </div>

            {/* Admin Bypass Code - Registration only */}
            <AnimatePresence>
              {!isLogin && isCommander && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-2"
                >
                  <label className="block text-[9px] font-mono text-gold uppercase tracking-[0.2em] ml-1 font-bold italic">Tactical Bypass Required</label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <Key className="h-4 w-4 text-gold/40 group-focus-within:text-gold transition-colors" />
                    </div>
                    <input
                      type="password"
                      value={bypassCode}
                      onChange={(e) => setBypassCode(e.target.value)}
                      className="w-full bg-gold/5 border border-gold/20 rounded-lg py-3 pl-11 pr-4 text-gold font-mono text-sm focus:bg-gold/10 transition-all outline-none placeholder:text-gold/20"
                      placeholder="ENTER O-5 BYPASS CODE"
                      required
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="submit"
              disabled={loading}
              className="w-full relative group mt-4"
            >
              <div className={`absolute inset-0 blur-md opacity-20 group-hover:opacity-40 transition-opacity rounded-lg ${
                isCommander ? 'bg-gold' : 'bg-bull'
              }`} />
              <div className={`relative flex items-center justify-center gap-3 py-3 rounded-lg font-mono font-bold text-[11px] tracking-[0.2em] transition-all text-bg-terminal ${
                isCommander ? 'bg-gold hover:bg-gold-bright shadow-[0_4px_15px_rgba(197,160,89,0.3)]' : 'bg-bull hover:bg-bull/90 shadow-[0_4px_15px_rgba(62,207,142,0.2)]'
              }`}>
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-bg-terminal" />
                ) : (
                  <>
                    {isLogin ? 'INITIATE ENTRY' : 'ESTABLISH IDENTITY'}
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </div>
            </button>
          </form>

          <div className="mt-10 pt-6 border-t border-white/5 text-center">
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="text-neu/60 hover:text-white font-mono text-[9px] uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-2 mx-auto"
            >
              <Terminal className="w-3 h-3 opacity-50" />
              {isLogin ? 'Switch to Registration Mode' : 'Already Part of the Network? Login'}
            </button>
          </div>
        </div>

        <p className="mt-8 text-center text-neu/20 font-mono text-[8px] uppercase tracking-[0.4em]">
          Alpha Intelligence Platform · Secure Entry Node
        </p>
      </motion.div>
    </div>
  );
}
