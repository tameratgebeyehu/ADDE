'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Database, Profile } from '@adde/supabase';
import { AlertTriangle, ShieldAlert, UserX, Activity, ArrowUpRight } from 'lucide-react';

export default function RiskMonitorPage() {
  const [atRiskUsers, setAtRiskUsers] = useState<Profile[]>([]);
  const [disputes, setDisputes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const supabase = createClientComponentClient<Database>();

  useEffect(() => {
    async function loadRiskData() {
      // 1. Fetch users with low trust score (< 30)
      const { data: users } = await supabase
        .from('profiles')
        .select('*')
        .lt('trust_score', 30)
        .order('trust_score', { ascending: true })
        .limit(10);
      
      if (users) setAtRiskUsers(users);

      // 2. Fetch open disputes
      const { data: openDisputes } = await supabase
        .from('disputes')
        .select(`
          *,
          profiles:raised_by (display_name, phone)
        `)
        .eq('status', 'open')
        .order('created_at', { ascending: false });

      if (openDisputes) setDisputes(openDisputes);

      setLoading(false);
    }

    loadRiskData();
  }, []);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-headline font-extrabold mb-2 text-error">Risk Monitor</h1>
        <p className="text-foreground/60">Live feed of suspicious activity, low-trust users, and platform disputes.</p>
      </div>

      {/* High Level Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCard 
          icon={<ShieldAlert className="text-error" />} 
          title="Active Disputes" 
          value={disputes.length} 
          trend="+12% this week" 
          urgent={disputes.length > 5}
        />
        <MetricCard 
          icon={<UserX className="text-warning" />} 
          title="At-Risk Accounts" 
          value={atRiskUsers.length} 
          trend="-3% this week" 
        />
        <MetricCard 
          icon={<Activity className="text-accent" />} 
          title="Cancelled Orders (24h)" 
          value={14} 
          trend="Normal" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* At-Risk Users Table */}
        <div className="glass-panel rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <AlertTriangle className="text-warning" size={20} />
            <h2 className="text-xl font-headline font-bold">Low Trust Accounts</h2>
          </div>
          
          {loading ? (
            <div className="py-10 text-center"><div className="inline-block w-6 h-6 border-2 border-secondary border-t-transparent rounded-full animate-spin"></div></div>
          ) : atRiskUsers.length === 0 ? (
            <p className="text-foreground/40 text-center py-10">No accounts currently at risk.</p>
          ) : (
            <div className="space-y-4">
              {atRiskUsers.map(user => (
                <div key={user.id} className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-surface-high flex items-center justify-center font-bold">
                      {user.display_name?.[0] || '?'}
                    </div>
                    <div>
                      <p className="font-bold">{user.display_name || 'Unknown User'}</p>
                      <p className="text-xs text-foreground/40">{user.role.toUpperCase()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <p className="text-xs text-foreground/40 uppercase font-bold tracking-widest">Trust Score</p>
                      <p className="font-headline font-bold text-error">{user.trust_score}</p>
                    </div>
                    <button className="text-secondary hover:text-white transition-colors" title="Review Account">
                      <ArrowUpRight size={20} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Live Disputes Feed */}
        <div className="glass-panel rounded-2xl p-6 border border-error/20">
          <div className="flex items-center gap-2 mb-6">
            <ShieldAlert className="text-error" size={20} />
            <h2 className="text-xl font-headline font-bold">Open Disputes Feed</h2>
          </div>

          {loading ? (
            <div className="py-10 text-center"><div className="inline-block w-6 h-6 border-2 border-secondary border-t-transparent rounded-full animate-spin"></div></div>
          ) : disputes.length === 0 ? (
            <p className="text-foreground/40 text-center py-10">All clear. No active disputes.</p>
          ) : (
            <div className="space-y-4">
              {disputes.map(dispute => (
                <div key={dispute.id} className="p-4 bg-error/5 rounded-xl border border-error/20">
                  <div className="flex justify-between items-start mb-2">
                    <span className="bg-error/20 text-error text-[10px] px-2 py-1 rounded font-bold uppercase tracking-wider">
                      {dispute.reason}
                    </span>
                    <span className="text-xs text-foreground/40">
                      {new Date(dispute.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm font-bold mb-1">Order: {dispute.order_id.slice(0, 8)}</p>
                  <p className="text-sm text-foreground/60 mb-3">{dispute.description}</p>
                  <div className="flex justify-between items-center pt-3 border-t border-error/10">
                    <span className="text-xs text-foreground/60">
                      Raised by: <span className="font-bold text-white">{dispute.profiles?.display_name}</span>
                    </span>
                    <button className="text-xs font-bold text-error hover:text-white transition-colors">
                      Review Case →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MetricCard({ icon, title, value, trend, urgent = false }: { icon: React.ReactNode; title: string; value: number | string; trend: string; urgent?: boolean }) {
  return (
    <div className={`glass-panel p-6 rounded-2xl border ${urgent ? 'border-error shadow-[0_0_15px_rgba(255,59,48,0.2)]' : 'border-white/5'}`}>
      <div className="flex justify-between items-start mb-4">
        <div className="p-3 bg-surface-high rounded-xl">
          {icon}
        </div>
        <span className={`text-xs font-bold ${urgent ? 'text-error' : 'text-foreground/40'}`}>
          {trend}
        </span>
      </div>
      <div>
        <h3 className="text-sm font-bold text-foreground/60 uppercase tracking-widest mb-1">{title}</h3>
        <p className={`text-4xl font-headline font-extrabold ${urgent ? 'text-error' : 'text-white'}`}>{value}</p>
      </div>
    </div>
  );
}
