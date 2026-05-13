import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Users, Shield, User as UserIcon, Clock, Search, RefreshCw, ChevronRight } from 'lucide-react';

interface SystemUser {
  id: number;
  username: string;
  role: string;
  createdAt: string;
}

interface UserRegistryProps {
  token: string;
}

export default function UserRegistry({ token }: UserRegistryProps) {
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setUsers(data.data);
      }
    } catch (err) {
      console.error("Failed to fetch user database", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(search.toLowerCase()) || 
    u.role.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="h-full flex flex-col gap-6">
      {/* Header Area */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gold/10 border border-gold/20 flex items-center justify-center">
            <Users className="w-6 h-6 text-gold" />
          </div>
          <div>
            <h2 className="text-2xl font-serif text-white tracking-tight">User Registry</h2>
            <p className="text-[10px] text-neu font-mono uppercase tracking-[0.2em]">Personnel & Clearance Management</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative group w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neu group-focus-within:text-gold transition-colors" />
            <input 
              type="text" 
              placeholder="SEARCH OPERATORS..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-bg-2 border border-white/5 rounded-lg py-2.5 pl-10 pr-4 text-[10px] font-mono text-white focus:border-gold/30 outline-none transition-all placeholder:text-neu/30 tracking-widest uppercase"
            />
          </div>
          <button 
            onClick={fetchUsers}
            className="p-2.5 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 text-neu hover:text-gold transition-all"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="flex-1 card-quant overflow-hidden flex flex-col">
        <div className="overflow-x-auto overflow-y-auto custom-scrollbar">
          <table className="w-full text-left">
            <thead className="bg-white/5 border-b border-white/10 sticky top-0 z-10">
              <tr>
                <th className="px-6 py-4 text-[9px] font-bold text-neu uppercase tracking-[0.2em]">Deployment Date</th>
                <th className="px-6 py-4 text-[9px] font-bold text-neu uppercase tracking-[0.2em]">Operator ID</th>
                <th className="px-6 py-4 text-[9px] font-bold text-neu uppercase tracking-[0.2em]">Identity Tag</th>
                <th className="px-6 py-4 text-[9px] font-bold text-neu uppercase tracking-[0.2em]">Clearance Level</th>
                <th className="px-6 py-4 text-[9px] font-bold text-neu uppercase tracking-[0.2em]">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono text-[11px]">
              {loading && users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-24 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <RefreshCw className="w-8 h-8 text-gold animate-spin opacity-20" />
                      <span className="text-[10px] text-neu/50 uppercase tracking-widest">Accessing Human Resources Database...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-white/5 transition-colors group">
                  <td className="px-6 py-4 text-neu/60">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-gold/60 font-bold">
                    #{u.id.toString().padStart(6, '0')}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-neu group-hover:text-gold transition-colors">
                        <UserIcon className="w-4 h-4" />
                      </div>
                      <span className="text-white font-bold">{u.username}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border ${
                      u.role === 'commander' 
                        ? 'bg-gold/10 border-gold/30 text-gold shadow-[0_0_10px_rgba(197,160,89,0.1)]' 
                        : 'bg-bull/10 border-bull/30 text-bull'
                    }`}>
                      <Shield className="w-3 h-3" />
                      <span className="text-[9px] font-bold uppercase tracking-wider">
                        {u.role === 'commander' ? 'LEVEL O-5 COMMANDER' : 'LEVEL O-2 OPERATOR'}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                       <div className="w-1.5 h-1.5 rounded-full bg-bull animate-pulse shadow-[0_0_8px_var(--color-bull)]" />
                       <span className="text-[9px] text-bull font-bold uppercase">ACTIVE_DUTY</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
