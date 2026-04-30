'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Database, Profile, Store } from '@adde/supabase';
import { TrendingUp, ShoppingBag, Truck, Package, Activity, Zap, ShieldCheck } from 'lucide-react';

export default function DashboardPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [store, setStore] = useState<Store | null>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>({
    activeListings: 0,
    totalVolume: 0,
    pendingWithdrawals: 0,
    activeDisputes: 0,
    pendingVerifications: 0,
    logisticsActivity: [] as any[]
  });
  
  const supabase = createClientComponentClient<Database>();

  useEffect(() => {
    async function loadData() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

      if (profileData) {
        setProfile(profileData);
        
        // Fetch Real-time Admin Stats
          const [
            { count: listingCount },
            { data: volumeData },
            { count: withdrawalCount },
            { count: disputeCount },
            { count: verificationCount },
            { data: zoneData }
          ] = await Promise.all([
            supabase.from('products').select('*', { count: 'exact', head: true }).eq('status', 'active'),
            supabase.from('transactions').select('amount, created_at'),
            supabase.from('withdrawals').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
            supabase.from('disputes').select('*', { count: 'exact', head: true }).in('status', ['pending', 'under_review']),
            supabase.from('verification_requests').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
            supabase.from('shipping_zones').select('name, base_fee').limit(5)
          ]);

          const totalVol = volumeData?.reduce((acc, curr) => acc + (curr.amount > 0 ? curr.amount : 0), 0) || 0;

          setStats({
            activeListings: listingCount || 0,
            totalVolume: totalVol,
            pendingWithdrawals: withdrawalCount || 0,
            activeDisputes: disputeCount || 0,
            pendingVerifications: verificationCount || 0,
            logisticsActivity: zoneData || []
          });
        }

        if (profileData.role === 'seller') {
          const { data: storeData } = await supabase
            .from('stores')
            .select('*')
            .eq('owner_id', session.user.id)
            .single();
          setStore(storeData);
        }
      }
      setLoading(false);
    }
    loadData();
  }, []);

  if (loading) return null;

  return (
    <div className="p-10 space-y-10">
      {/* Welcome Card - Hero Style */}
      <div className="relative p-10 rounded-[2rem] bg-gradient-to-br from-primary via-primary/80 to-secondary/20 border border-white/10 overflow-hidden shadow-2xl">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/10 mb-6">
            <TrendingUp size={12} className="text-accent" />
            <span className="text-[10px] font-black tracking-widest text-white uppercase">Performance Update</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-headline font-black tracking-tighter mb-4 text-white">
            Welcome back, {profile?.display_name?.split(' ')[0]}!
          </h1>
          <p className="text-lg text-white/60 max-w-xl font-medium leading-relaxed">
            Your trust score is currently <span className="text-accent font-black">{profile?.trust_score}</span>. 
            {profile?.role === 'seller' 
              ? " You've surpassed your weekly sales target by 14%. The market is favoring your store."
              : " There are critical system updates: 5 pending verifications and 2 disputes awaiting your decision."
            }
          </p>
        </div>
        
        {/* Abstract Background Shapes */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-accent/20 rounded-full blur-[100px] -mr-20 -mt-20 animate-pulse" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/5 rounded-full blur-[80px] -ml-20 -mb-20" />
      </div>

      {/* Stat Grid - Steel & Glass */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Market Volume" 
          value={`ETB ${stats.totalVolume.toLocaleString()}`} 
          change="+12.5% from last month" 
          highlight 
        />
        <StatCard 
          title="Active Escrows" 
          value={stats.activeListings.toString()} 
          change="Awaiting fulfillment" 
          status="accent"
        />
        <StatCard 
          title="Platform Trust" 
          value="98.2%" 
          change="0.2% increase" 
          status="success"
        />
        <StatCard 
          title="Active Disputes" 
          value={stats.activeDisputes.toString()} 
          change="Requires attention" 
          status={stats.activeDisputes > 0 ? "error" : "success"}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Activity - Elite Feed */}
        <div className="lg:col-span-2 rounded-[2rem] border border-white/5 bg-surface-container/20 backdrop-blur-sm overflow-hidden shadow-xl">
          <div className="p-8 border-b border-white/5 flex items-center justify-between bg-white/5">
            <div>
              <h3 className="font-headline font-black text-xl tracking-tight">Platform Pulse</h3>
              <p className="text-xs text-foreground/40 font-bold uppercase tracking-widest mt-1">Global Transaction Stream</p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-success/10 border border-success/20">
              <span className="w-2 h-2 rounded-full bg-success animate-pulse"></span>
              <span className="text-[10px] font-black text-success uppercase tracking-widest">Live Engine</span>
            </div>
          </div>
          <div className="p-8">
             <div className="space-y-4">
               {[1, 2, 3, 4].map(i => (
                 <div key={i} className="flex items-center justify-between p-5 rounded-2xl bg-white/[0.02] border border-white/[0.03] hover:border-white/10 hover:bg-white/[0.05] transition-all group cursor-pointer">
                   <div className="flex items-center gap-5">
                     <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20 group-hover:scale-110 transition-transform">
                       <ShoppingBag className="text-primary w-5 h-5" />
                     </div>
                     <div>
                       <p className="text-sm font-black tracking-tight">Handmade Leather Boots <span className="text-foreground/40 font-medium">Sold in</span> Addis Ababa</p>
                       <p className="text-[10px] font-bold text-foreground/20 uppercase tracking-widest mt-1">Verified Transaction • 2m ago</p>
                     </div>
                   </div>
                   <div className="text-right">
                     <p className="font-headline font-black text-success tracking-tight">+ ETB 2,450</p>
                     <p className="text-[10px] font-black text-accent uppercase tracking-widest">Handshake Clear</p>
                   </div>
                 </div>
               ))}
             </div>
          </div>
        </div>

        {/* Revenue Chart - Elegant SVG */}
        <div className="rounded-[2rem] border border-white/5 bg-surface-container/20 backdrop-blur-sm overflow-hidden shadow-xl flex flex-col">
          <div className="p-8 border-b border-white/5 bg-white/5 flex items-center justify-between">
            <div>
              <h3 className="font-headline font-black text-xl tracking-tight">Monthly Revenue</h3>
              <p className="text-xs text-foreground/40 font-bold uppercase tracking-widest mt-1">ETB Volume (30 Days)</p>
            </div>
            <div className="text-right">
              <h4 className="font-headline font-black text-2xl tracking-tighter text-accent">ETB {stats.totalVolume.toLocaleString()}</h4>
              <p className="text-[10px] font-black text-success uppercase tracking-widest">+14% Growth</p>
            </div>
          </div>
          <div className="flex-1 p-8 relative flex items-end min-h-[250px]">
            {/* Grid lines */}
            <div className="absolute inset-x-8 top-8 bottom-12 flex flex-col justify-between z-0">
              {[1,2,3,4].map(i => <div key={i} className="w-full border-t border-white/5 border-dashed" />)}
            </div>

            {/* Minimal SVG Chart */}
            <div className="relative w-full h-full flex items-end z-10 pt-4">
              <svg className="absolute w-full h-[calc(100%-24px)] overflow-visible bottom-6" preserveAspectRatio="none" viewBox="0 0 100 100">
                <defs>
                  <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="rgba(var(--primary), 0.4)" />
                    <stop offset="100%" stopColor="rgba(var(--primary), 0)" />
                  </linearGradient>
                  <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="hsl(var(--primary))" />
                    <stop offset="100%" stopColor="hsl(var(--accent))" />
                  </linearGradient>
                </defs>
                <path d="M0,100 L0,70 Q20,30 50,60 T100,10 L100,100 Z" fill="url(#revenueGrad)" />
                <path d="M0,70 Q20,30 50,60 T100,10" fill="none" stroke="url(#lineGrad)" strokeWidth="3" strokeLinecap="round" className="drop-shadow-[0_0_12px_rgba(var(--accent),0.6)]" />
                
                {/* Data Points */}
                <circle cx="50" cy="60" r="2" fill="#fff" className="drop-shadow-[0_0_4px_#fff]" />
                <circle cx="100" cy="10" r="3" fill="hsl(var(--accent))" className="drop-shadow-[0_0_8px_hsl(var(--accent))]" />
              </svg>
              
              {/* X Axis Labels */}
              <div className="absolute bottom-0 left-0 right-0 flex justify-between items-end text-[10px] font-black text-foreground/40 uppercase tracking-widest">
                <span>Week 1</span>
                <span>Week 2</span>
                <span>Week 3</span>
                <span className="text-accent">Week 4</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, change, highlight = false, status = 'success' }: { title: string; value: string; change?: string; highlight?: boolean; status?: string }) {
  const statusColors = {
    success: 'text-success',
    warning: 'text-warning',
    accent: 'text-accent',
    error: 'text-error'
  };

  return (
    <div className={`
      p-8 rounded-[2rem] border border-white/5 transition-all hover:border-white/20 group relative overflow-hidden
      ${highlight ? 'bg-primary/10' : 'bg-surface-container/20 backdrop-blur-sm'}
    `}>
      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground/40 mb-4">{title}</p>
      <p className="text-3xl font-headline font-black tracking-tighter mb-2 group-hover:translate-x-1 transition-transform">{value}</p>
      {change && (
        <div className="flex items-center gap-2">
          <TrendingUp size={12} className={statusColors[status as keyof typeof statusColors]} />
          <p className={`text-[10px] font-black uppercase tracking-widest ${statusColors[status as keyof typeof statusColors]}`}>{change}</p>
        </div>
      )}
      
      {/* Subtle Bottom Glow */}
      <div className={`absolute bottom-0 left-0 w-full h-1 opacity-20 ${highlight ? 'bg-primary' : 'bg-white/10'}`} />
    </div>
  );
}
