'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  ShieldAlert, 
  Activity, 
  Globe, 
  Lock, 
  Unlock, 
  Terminal,
  Zap,
  Server,
  Database,
  Cpu,
  Users,
  ShoppingCart,
  CreditCard,
  Eye
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';

export default function CommandCenterPage() {
  const [isLocked, setIsLocked] = useState(false);
  const [activeUsers, setActiveUsers] = useState(1242);
  const [systemLoad, setSystemLoad] = useState(24);
  const [auditLog, setAuditLog] = useState<any[]>([]);
  const supabase = createClientComponentClient();

  // Simulated real-time metrics
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveUsers(prev => prev + Math.floor(Math.random() * 10) - 5);
      setSystemLoad(prev => Math.min(100, Math.max(10, prev + Math.floor(Math.random() * 4) - 2)));
    }, 3000);

    fetchAuditLogs();

    return () => clearInterval(interval);
  }, []);

  async function fetchAuditLogs() {
    const { data } = await supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (data) setAuditLog(data);
  }

  const chartData = [
    { time: '10:00', load: 30, users: 1100 },
    { time: '11:00', load: 45, users: 1150 },
    { time: '12:00', load: 60, users: 1250 },
    { time: '13:00', load: 40, users: 1300 },
    { time: '14:00', load: systemLoad, users: activeUsers },
  ];

  return (
    <div className="p-10 max-w-[1600px] mx-auto space-y-10 animate-in fade-in duration-700">
      {/* Critical Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8">
        <div>
          <div className="flex items-center gap-2 mb-2 text-accent">
            <Terminal size={14} className="animate-pulse" />
            <span className="text-[10px] font-black tracking-[0.4em] uppercase">Security Level 1 / Authorized Access Only</span>
          </div>
          <h1 className="text-5xl font-headline font-black text-white tracking-tighter">Command Center</h1>
        </div>

        <div className="flex items-center gap-4 p-2 bg-white/5 rounded-[24px] border border-white/5 backdrop-blur-xl">
           <div className={`flex items-center gap-3 px-6 py-4 rounded-2xl transition-all ${isLocked ? 'bg-error text-white' : 'bg-success/10 text-success'}`}>
              {isLocked ? <Lock size={20} /> : <Unlock size={20} />}
              <div className="flex flex-col">
                 <span className="text-[10px] font-black uppercase tracking-widest leading-none mb-1">System State</span>
                 <span className="text-sm font-black uppercase">{isLocked ? 'Lockdown Active' : 'Normal Operations'}</span>
              </div>
           </div>
           <button 
             onClick={() => setIsLocked(!isLocked)}
             className={`px-8 py-4 rounded-2xl font-headline font-black text-xs uppercase tracking-[0.2em] transition-all hover:scale-105 active:scale-95 ${isLocked ? 'bg-white text-black' : 'bg-error text-white shadow-xl shadow-error/20'}`}
           >
             {isLocked ? 'Lift Lockdown' : 'Trigger Emergency Lockdown'}
           </button>
        </div>
      </div>

      {/* Real-time Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
         <StatusCard label="Active Nodes" value={activeUsers.toString()} icon={<Users />} color="text-accent" />
         <StatusCard label="System Load" value={`${systemLoad}%`} icon={<Cpu />} color={systemLoad > 80 ? 'text-error' : 'text-success'} />
         <StatusCard 
          label="Conflict Queue" 
          value="12" 
          icon={<ShieldAlert />} 
          color="text-warning" 
          href="/dashboard/command-center/disputes"
         />
         <StatusCard label="DB Latency" value="14ms" icon={<Database />} color="text-secondary" />
         <StatusCard label="Network" value="1.2 Gbps" icon={<Activity />} color="text-white" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-10">
         {/* System Load Chart */}
         <div className="xl:col-span-2 glass-panel p-8 rounded-[48px] border border-white/5 bg-white/[0.01]">
            <div className="flex justify-between items-center mb-10">
               <h3 className="text-xl font-headline font-black text-white">Platform Health Pulse</h3>
               <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-accent" /><span className="text-[10px] font-bold text-foreground/40 uppercase">Users</span></div>
                  <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-secondary" /><span className="text-[10px] font-bold text-foreground/40 uppercase">Load</span></div>
               </div>
            </div>
            <div className="h-[400px] w-full">
               <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                     <defs>
                        <linearGradient id="colorLoad" x1="0" y1="0" x2="0" y2="1">
                           <stop offset="5%" stopColor="#00E5FF" stopOpacity={0.3}/>
                           <stop offset="95%" stopColor="#00E5FF" stopOpacity={0}/>
                        </linearGradient>
                     </defs>
                     <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                     <XAxis dataKey="time" stroke="#ffffff20" fontSize={10} axisLine={false} tickLine={false} />
                     <Tooltip 
                        contentStyle={{ backgroundColor: '#000', border: '1px solid #ffffff10', borderRadius: '16px', fontSize: '12px' }}
                     />
                     <Area type="monotone" dataKey="load" stroke="#00E5FF" fillOpacity={1} fill="url(#colorLoad)" strokeWidth={4} />
                     <Area type="monotone" dataKey="users" stroke="#FFD600" fillOpacity={0} strokeWidth={2} strokeDasharray="5 5" />
                  </AreaChart>
               </ResponsiveContainer>
            </div>
         </div>

         {/* Real-time Audit Feed */}
         <div className="glass-panel p-8 rounded-[48px] border border-white/5 bg-white/[0.01] flex flex-col">
            <div className="flex items-center justify-between mb-8">
               <h3 className="text-xl font-headline font-black text-white">Live Intelligence</h3>
               <div className="p-2 rounded-xl bg-white/5 text-white/40"><Eye size={16} /></div>
            </div>
            <div className="flex-1 space-y-6 overflow-hidden">
               <AuditItem type="ORDER" content="New order #AD-9821 verified via QR" time="Just now" />
               <AuditItem type="WALLET" content="Withdrawal request: ETB 12,000 (Store: Habesha Wear)" time="2m ago" />
               <AuditItem type="SECURITY" content="Failed login attempt from unauthorized IP" time="5m ago" status="warning" />
               <AuditItem type="PRO" content="Merchant 'Zema Electronics' upgraded to Pro" time="12m ago" status="success" />
               <AuditItem type="SYSTEM" content="Regional Hub (Addis) reaching 90% capacity" time="15m ago" status="warning" />
               <AuditItem type="ORDER" content="Handshake completed for #AD-9710" time="18m ago" />
            </div>
            <button className="w-full py-4 mt-8 rounded-2xl bg-white/5 text-[10px] font-black uppercase tracking-widest text-foreground/40 hover:bg-white/10 transition-all">
               View Full Audit Trail
            </button>
         </div>
      </div>
    </div>
  );
}

function StatusCard({ label, value, icon, color, href }: any) {
  const CardContent = (
    <div className="glass-panel p-8 rounded-[40px] border border-white/5 bg-white/[0.02] group hover:bg-white/[0.04] transition-all h-full">
       <div className={`p-4 rounded-2xl bg-white/5 w-fit mb-6 ${color} group-hover:scale-110 transition-transform`}>
          {icon}
       </div>
       <div className="flex flex-col">
          <span className="text-[10px] font-black text-foreground/30 uppercase tracking-[0.2em] mb-1">{label}</span>
          <span className="text-3xl font-headline font-black text-white tracking-tighter">{value}</span>
       </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block cursor-pointer">
        {CardContent}
      </Link>
    );
  }

  return CardContent;
}

function AuditItem({ type, content, time, status }: any) {
  const getColors = () => {
    if (status === 'warning') return 'text-warning bg-warning/10 border-warning/20';
    if (status === 'success') return 'text-success bg-success/10 border-success/20';
    return 'text-accent bg-accent/10 border-accent/20';
  };

  return (
    <div className="flex gap-4 group cursor-default">
       <div className={`w-1 h-12 rounded-full transition-all group-hover:h-14 ${status === 'warning' ? 'bg-warning' : 'bg-accent'}`} />
       <div className="flex-1">
          <div className="flex items-center justify-between mb-1">
             <span className={`text-[9px] font-black px-2 py-0.5 rounded border uppercase tracking-widest ${getColors()}`}>{type}</span>
             <span className="text-[10px] font-bold text-foreground/20 uppercase">{time}</span>
          </div>
          <p className="text-xs text-foreground/70 font-medium leading-relaxed group-hover:text-white transition-colors">{content}</p>
       </div>
    </div>
  );
}
