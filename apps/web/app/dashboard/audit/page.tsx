'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  History, 
  User, 
  Shield, 
  Clock, 
  Database as DbIcon,
  ChevronRight,
  Filter,
  Search,
  Activity,
  AlertCircle,
  FileCode,
  X,
  RefreshCw,
  Terminal,
  ExternalLink,
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import { format } from 'date-fns';

interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_data: any;
  new_data: any;
  created_at: string;
  profiles: {
    display_name: string | null;
    role: string;
  } | null;
}

export default function AuditTerminal() {
  const supabase = createClientComponentClient();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchLogs();

    // Subscribe to realtime audit updates
    const channel = supabase
      .channel('audit_feed')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'audit_logs' }, (payload) => {
        // Optimistically add to top of feed
        fetchLogs(); // Re-fetch to get profile joins
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [filter]);

  const fetchLogs = async () => {
    let query = supabase
      .from('audit_logs')
      .select(`
        *,
        profiles:actor_id (display_name, role)
      `)
      .order('created_at', { ascending: false })
      .limit(100);

    if (filter !== 'all') {
      query = query.eq('entity_type', filter);
    }

    const { data, error } = await query;
    if (!error && data) setLogs(data as any);
    setLoading(false);
  };

  const getActionColor = (action: string) => {
    const a = action.toLowerCase();
    if (a.includes('security') || a.includes('lockdown') || a.includes('emergency')) return 'text-error bg-error/10 border-error/20';
    if (a.includes('verify') || a.includes('approve') || a.includes('resolve')) return 'text-success bg-success/10 border-success/20';
    if (a.includes('delete') || a.includes('remove')) return 'text-warning bg-warning/10 border-warning/20';
    return 'text-accent bg-accent/10 border-accent/20';
  };

  const filteredLogs = logs.filter(log => 
    log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.entity_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.profiles?.display_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-8 max-w-[1600px] mx-auto space-y-8 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Terminal size={16} className="text-white/40 animate-pulse" />
            <span className="text-[10px] font-black tracking-[0.3em] uppercase text-white/40">Immutable Audit Protocol</span>
          </div>
          <h1 className="text-4xl font-headline font-black text-white">Registry Terminal</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/20" size={14} />
            <input 
              type="text" 
              placeholder="Filter events..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-white/5 border border-white/10 rounded-xl py-2 pl-10 pr-4 text-xs text-white placeholder:text-white/20 focus:ring-1 focus:ring-accent outline-none w-64 transition-all"
            />
          </div>
          <select 
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-xl py-2 px-4 text-xs text-white outline-none cursor-pointer hover:bg-white/10 transition-all"
          >
            <option value="all">All Entities</option>
            <option value="profile">Profiles</option>
            <option value="order">Orders</option>
            <option value="wallet">Wallets</option>
            <option value="system">System</option>
          </select>
          <button 
            onClick={fetchLogs}
            className="p-2.5 bg-white/5 rounded-xl border border-white/10 text-white/40 hover:text-white hover:bg-white/10 transition-all"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Live Feed */}
        <div className="lg:col-span-8 space-y-2 max-h-[calc(100vh-250px)] overflow-y-auto pr-2 custom-scrollbar">
          {loading ? (
            <div className="p-12 text-center border border-dashed border-white/10 rounded-2xl">
              <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-xs text-white/40 font-mono">Connecting to Secure Stream...</p>
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="p-12 text-center border border-dashed border-white/10 rounded-2xl opacity-40">
              <History size={32} className="mx-auto mb-4" />
              <p className="text-sm font-bold">No Events Found</p>
            </div>
          ) : filteredLogs.map((log) => (
            <div 
              key={log.id}
              onClick={() => setSelectedLog(log)}
              className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center gap-6 ${
                selectedLog?.id === log.id 
                  ? 'bg-accent/10 border-accent' 
                  : 'bg-white/5 border-white/10 hover:border-white/20'
              }`}
            >
              <div className="w-32 flex-shrink-0">
                <p className="text-[10px] font-mono text-white/40 uppercase">
                  {format(new Date(log.created_at), 'HH:mm:ss.SSS')}
                </p>
                <p className="text-[8px] font-mono text-white/20 uppercase tracking-tighter">
                  {format(new Date(log.created_at), 'MMM dd, yyyy')}
                </p>
              </div>

              <div className="flex-shrink-0 w-40">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-white/5 flex items-center justify-center border border-white/10">
                    <User size={12} className="text-white/40" />
                  </div>
                  <div className="truncate">
                    <p className="text-[10px] font-black text-white truncate">{log.profiles?.display_name || 'SYSTEM'}</p>
                    <p className="text-[8px] text-white/20 uppercase font-black">{log.profiles?.role || 'CORE'}</p>
                  </div>
                </div>
              </div>

              <div className="flex-1">
                <span className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border ${getActionColor(log.action)}`}>
                  {log.action.replace(/_/g, ' ')}
                </span>
              </div>

              <div className="w-32 flex-shrink-0">
                <p className="text-[10px] font-black text-white/40 uppercase tracking-tighter flex items-center gap-1">
                  <DbIcon size={10} /> {log.entity_type}
                </p>
                <p className="text-[8px] font-mono text-white/20 truncate italic">
                  ID: {log.entity_id?.slice(0, 8)}...
                </p>
              </div>

              <ChevronRight size={14} className={`text-white/10 group-hover:text-accent transition-colors ${selectedLog?.id === log.id ? 'text-accent' : ''}`} />
            </div>
          ))}
        </div>

        {/* Insight Panel */}
        <div className="lg:col-span-4">
          {selectedLog ? (
            <div className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden sticky top-8 animate-in slide-in-from-right-4 duration-500 flex flex-col h-[calc(100vh-250px)]">
              <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/[0.02]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center border border-white/10 text-accent">
                    <Activity size={18} />
                  </div>
                  <div>
                    <h2 className="font-headline font-black text-sm text-white uppercase tracking-wider">Event Inspector</h2>
                    <p className="text-[8px] font-mono text-white/40 uppercase">Sequence: {selectedLog.id.slice(0, 8)}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedLog(null)}
                  className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors"
                >
                  <X size={14} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                {/* Event Summary Card */}
                <div className="p-5 bg-white/5 rounded-2xl border border-white/10 space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black text-white/20 uppercase tracking-widest">Protocol Action</span>
                    <span className={`text-[10px] font-black uppercase ${getActionColor(selectedLog.action).split(' ')[0]}`}>
                      {selectedLog.action}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black text-white/20 uppercase tracking-widest">Origin Actor</span>
                    <span className="text-[10px] font-bold text-white">{selectedLog.profiles?.display_name || 'SYSTEM CORE'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black text-white/20 uppercase tracking-widest">Entity Target</span>
                    <span className="text-[10px] font-bold text-white uppercase">{selectedLog.entity_type}</span>
                  </div>
                </div>

                {/* Payload Diff */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] flex items-center gap-2">
                      <FileCode size={12} /> Data Payload
                    </label>
                    <button 
                      onClick={() => navigator.clipboard.writeText(JSON.stringify(selectedLog, null, 2))}
                      className="text-[10px] font-bold text-accent hover:underline"
                    >
                      Copy JSON
                    </button>
                  </div>

                  <div className="space-y-4">
                    {selectedLog.old_data && (
                      <div>
                        <p className="text-[8px] font-black text-white/20 uppercase mb-2 tracking-tighter">Previous State</p>
                        <pre className="p-4 bg-black/40 rounded-xl border border-white/5 text-[10px] font-mono text-error/60 overflow-x-auto">
                          {JSON.stringify(selectedLog.old_data, null, 2)}
                        </pre>
                      </div>
                    )}
                    {selectedLog.new_data && (
                      <div>
                        <p className="text-[8px] font-black text-white/20 uppercase mb-2 tracking-tighter">
                          {selectedLog.old_data ? 'Transformed State' : 'Event Data'}
                        </p>
                        <pre className="p-4 bg-white/5 rounded-xl border border-white/10 text-[10px] font-mono text-success/80 overflow-x-auto">
                          {JSON.stringify(selectedLog.new_data, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                </div>

                {selectedLog.action.includes('SECURITY') && (
                  <div className="p-4 bg-error/10 border border-error/20 rounded-xl flex items-start gap-3">
                    <ShieldAlert size={16} className="text-error mt-0.5" />
                    <div>
                      <p className="text-[10px] font-black text-error uppercase tracking-widest">Security Escalation</p>
                      <p className="text-xs text-error/60 mt-1 italic">This event has been flagged for automated threat assessment.</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-6 bg-white/[0.02] border-t border-white/10">
                <button 
                  className="w-full p-4 bg-accent text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:brightness-110 transition-all flex items-center justify-center gap-2 shadow-lg shadow-accent/20"
                >
                  Investigate Actor
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[500px] bg-white/[0.02] border border-dashed border-white/10 rounded-3xl flex flex-col items-center justify-center p-12 text-center">
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-6 border border-white/10 text-white/20">
                <Activity size={32} />
              </div>
              <h3 className="text-xl font-headline font-black text-white/60 uppercase">Select Event to Audit</h3>
              <p className="text-xs text-white/20 mt-2 max-w-[300px]">Live stream of system mutations, administrative overrides, and security signals.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
