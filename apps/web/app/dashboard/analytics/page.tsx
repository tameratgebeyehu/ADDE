'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  TrendingUp, 
  Search, 
  BarChart3, 
  PieChart, 
  ArrowUpRight, 
  ArrowDownRight,
  Zap,
  Users,
  Lock,
  Globe,
  MapPin,
  DollarSign,
  Lightbulb,
  Compass,
  ArrowRight,
  TrendingDown
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  LineChart, 
  Line,
  Cell,
  AreaChart,
  Area
} from 'recharts';
import Link from 'next/link';
import ProIntelligencePulse from '@/components/dashboard/ProIntelligencePulse';
import RestockPredictions from '@/components/dashboard/RestockPredictions';

export default function AnalyticsPage() {
  const [profile, setProfile] = useState<any>(null);
  const [store, setStore] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [salesHistory, setSalesHistory] = useState<any[]>([]);
  const [regionalData, setRegionalData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const supabase = createClientComponentClient();

  async function loadData() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Fetch Profile & Store
    const [profileRes, storeRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).single(),
      supabase.from('stores').select('*').eq('owner_id', user.id).single()
    ]);

    setProfile(profileRes.data);
    setStore(storeRes.data);

    if (storeRes.data) {
      // 1. Basic Stats (All Sellers)
      const { data: products } = await supabase
        .from('products')
        .select('title, view_count, purchase_count, trending_score')
        .eq('store_id', storeRes.data.id)
        .order('view_count', { ascending: false });

      // 2. Sales Velocity (Pro Only)
      if (profileRes.data.is_pro) {
        const { data: orders } = await supabase
          .from('orders')
          .select('total_amount, created_at, shipping_address')
          .eq('store_id', storeRes.data.id)
          .order('created_at', { ascending: true });

        // Process Sales History
        const historyMap: any = {};
        const regionsMap: any = {};
        
        orders?.forEach(o => {
          const date = new Date(o.created_at).toLocaleDateString();
          historyMap[date] = (historyMap[date] || 0) + Number(o.total_amount);
          
          const region = o.shipping_address?.region || 'Addis Ababa';
          regionsMap[region] = (regionsMap[region] || 0) + 1;
        });

        setSalesHistory(Object.entries(historyMap).map(([name, value]) => ({ name, value })));
        setRegionalData(Object.entries(regionsMap).map(([name, value]) => ({ name, value })));
      }

      setStats({
        totalViews: products?.reduce((a, b) => a + (b.view_count || 0), 0) || 0,
        totalPurchases: products?.reduce((a, b) => a + (b.purchase_count || 0), 0) || 0,
        avgTrending: products?.reduce((a, b) => a + (b.trending_score || 0), 0) / (products?.length || 1),
        products: products?.slice(0, 8).map(p => ({
          name: p.title.slice(0, 15),
          views: p.view_count,
          orders: p.purchase_count
        }))
      });
    }

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="p-20 text-center">
        <div className="w-12 h-12 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto"></div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-[1600px] mx-auto space-y-10 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <BarChart3 size={16} className="text-accent" />
            <span className="text-[10px] font-black tracking-[0.3em] uppercase text-accent">Performance Intelligence</span>
          </div>
          <h1 className="text-4xl font-headline font-black text-white">Store Insights</h1>
        </div>

        {!profile?.is_pro && (
          <Link 
            href="/dashboard/pro"
            className="bg-accent/10 hover:bg-accent/20 border border-accent/20 px-6 py-3 rounded-2xl flex items-center gap-3 transition-all group"
          >
            <Lock size={18} className="text-accent group-hover:scale-110 transition-transform" />
            <div className="text-left">
              <p className="text-xs font-black text-white uppercase tracking-tight">Unlock Pro Analytics</p>
              <p className="text-[10px] text-accent font-bold uppercase tracking-widest opacity-60">Full Sales Velocity Hub</p>
            </div>
          </Link>
        )}
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <MetricCard label="Total Reach" value={stats?.totalViews || 0} sub="Cumulative Views" trend="+12.4%" icon={<Users className="text-secondary" />} />
        <MetricCard label="Conversions" value={stats?.totalPurchases || 0} sub="Lifetime Orders" trend="+5.2%" icon={<ShoppingBagIcon className="text-success" />} />
        <MetricCard label="Trust Score" value={profile?.trust_score || 0} sub="Network Reputation" trend="STABLE" icon={<ShieldIcon className="text-accent" />} />
        <MetricCard label="AI Visibility" value={`${Math.round((stats?.avgTrending || 0) * 100)}%`} sub="Discovery Rank" trend="+3.1%" icon={<Zap className="text-warning" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Sales Velocity (PRO ONLY) */}
        <div className="lg:col-span-2 glass-panel p-8 rounded-3xl border border-white/5 bg-white/[0.01] relative overflow-hidden h-[450px]">
          <div className="flex justify-between items-center mb-8 relative z-10">
            <div>
              <h3 className="text-xl font-headline font-black text-white flex items-center gap-2">
                <TrendingUp size={20} className="text-success" />
                Sales Velocity
              </h3>
              <p className="text-[10px] font-black uppercase tracking-widest text-foreground/20">Daily Revenue Distribution</p>
            </div>
          </div>

          {!profile?.is_pro ? (
            <div className="absolute inset-0 z-20 backdrop-blur-md bg-black/40 flex items-center justify-center p-12 text-center">
               <div className="space-y-6 max-w-sm">
                  <div className="w-16 h-16 rounded-3xl bg-accent/20 flex items-center justify-center text-accent mx-auto border border-accent/20">
                     <Lock size={32} />
                  </div>
                  <div>
                    <h4 className="text-xl font-headline font-black text-white">Premium Financial Insights</h4>
                    <p className="text-sm text-foreground/40 mt-2 font-medium">Upgrade to Pro to track your revenue trends, growth velocity, and payment distribution.</p>
                  </div>
                  <Link href="/dashboard/pro" className="inline-block bg-accent text-white px-8 py-4 rounded-2xl font-headline font-black text-xs uppercase tracking-widest shadow-xl shadow-accent/20 hover:brightness-110">
                    Get Pro Analytics
                  </Link>
               </div>
            </div>
          ) : (
            <div className="h-full pb-16">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={salesHistory}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="var(--accent)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                  <XAxis dataKey="name" stroke="rgba(255,255,255,0.2)" fontSize={10} axisLine={false} tickLine={false} />
                  <YAxis stroke="rgba(255,255,255,0.2)" fontSize={10} axisLine={false} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#000', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px' }}
                  />
                  <Area type="monotone" dataKey="value" stroke="var(--accent)" fillOpacity={1} fill="url(#colorValue)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Regional Reach (PRO ONLY) */}
        <div className="glass-panel p-8 rounded-3xl border border-white/5 bg-white/[0.01] relative overflow-hidden h-[450px]">
           <div className="mb-8 relative z-10">
              <h3 className="text-xl font-headline font-black text-white flex items-center gap-2">
                <MapPin size={20} className="text-secondary" />
                Customer Origins
              </h3>
              <p className="text-[10px] font-black uppercase tracking-widest text-foreground/20">Orders by Ethiopia Region</p>
           </div>

           {!profile?.is_pro ? (
            <div className="absolute inset-0 z-20 backdrop-blur-md bg-black/40 flex items-center justify-center p-8 text-center">
               <div className="space-y-4">
                  <Globe size={32} className="text-secondary/40 mx-auto" />
                  <p className="text-xs font-bold text-white/40 uppercase tracking-widest">Upgrade to reveal <br /> regional data</p>
               </div>
            </div>
           ) : (
             <div className="space-y-6">
                {regionalData.map((reg, i) => (
                  <div key={reg.name} className="space-y-2">
                    <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-tighter">
                       <span className="text-white/60">{reg.name}</span>
                       <span className="text-white">{reg.value} Orders</span>
                    </div>
                    <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                       <div 
                        className="h-full bg-secondary rounded-full" 
                        style={{ width: `${(reg.value / (stats?.totalPurchases || 1)) * 100}%` }} 
                       />
                    </div>
                  </div>
                ))}
                {regionalData.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center gap-4 py-20 opacity-20">
                     <MapPin size={48} />
                     <p className="text-xs font-black uppercase">No regional data yet</p>
                  </div>
                )}
             </div>
           )}
        </div>
      </div>

      {/* Product Funnel */}
      <div className="glass-panel p-8 rounded-[32px] border border-white/5 bg-white/[0.01]">
         <div className="mb-10">
            <h3 className="text-xl font-headline font-black text-white flex items-center gap-2">
              <Zap size={20} className="text-warning" />
              Conversion Funnel
            </h3>
            <p className="text-[10px] font-black uppercase tracking-widest text-foreground/20">Views vs. Sales Efficiency</p>
         </div>

         <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.products}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                <XAxis dataKey="name" stroke="rgba(255,255,255,0.2)" fontSize={10} axisLine={false} tickLine={false} />
                <YAxis stroke="rgba(255,255,255,0.2)" fontSize={10} axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#000', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px' }}
                />
                <Bar dataKey="views" fill="var(--secondary)" radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="orders" fill="var(--success)" radius={[4, 4, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
         </div>
      </div>

      {/* Market Pulse (PRO ONLY) */}
      <div className="relative pt-10 border-t border-white/5">
        {!profile?.is_pro ? (
          <>
            <div className="flex items-center justify-between mb-8">
               <div>
                  <h3 className="text-2xl font-headline font-black text-white flex items-center gap-3">
                    <Compass size={24} className="text-accent" />
                    Market Intelligence Pulse
                  </h3>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-foreground/20 mt-1">AI-Driven Global Opportunity Mapping</p>
               </div>
            </div>
            <div className="glass-panel p-12 rounded-[40px] border border-white/5 bg-gradient-to-br from-white/[0.03] to-transparent text-center">
               <div className="max-w-md mx-auto space-y-6">
                  <div className="w-20 h-20 rounded-[32px] bg-white/5 flex items-center justify-center text-white/20 mx-auto border border-white/10">
                     <Lightbulb size={40} />
                  </div>
                  <h4 className="text-2xl font-headline font-black text-white">Know what they want before they do.</h4>
                  <p className="text-sm text-foreground/40 font-medium leading-relaxed">
                    Market Intelligence Pulse gives you access to real-time search trends, high-demand category heatmaps, and regional price benchmarking across Ethiopia.
                  </p>
                  <Link href="/dashboard/pro" className="inline-flex items-center gap-3 bg-white text-black px-8 py-4 rounded-2xl font-headline font-black text-xs uppercase tracking-widest hover:bg-accent hover:text-white transition-all group">
                    Unlock Market Pulse
                    <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                  </Link>
               </div>
            </div>
          </>
        ) : (
          <ProIntelligencePulse />
        )}
      </div>

      {/* Restock Predictions AI Widget (Pro Only) */}
      {profile?.is_pro && (
        <div className="pt-10 border-t border-white/5">
          <div className="flex items-center gap-2 mb-6">
            <Zap size={16} className="text-warning" />
            <span className="text-[10px] font-black tracking-[0.3em] uppercase text-warning">Predictive Intelligence</span>
          </div>
          <RestockPredictions />
        </div>
      )}
    </div>
  );
}

function MetricCard({ label, value, sub, trend, icon }: any) {
  const isUp = trend.startsWith('+') || trend === 'STABLE';
  return (
    <div className="glass-panel p-6 rounded-3xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.04] transition-all group">
      <div className="flex justify-between items-start mb-6">
        <div className="w-12 h-12 rounded-2xl bg-white/[0.03] flex items-center justify-center border border-white/5 group-hover:scale-110 transition-transform">
          {icon}
        </div>
        <div className={`flex items-center gap-1 text-[9px] font-black px-2 py-1 rounded-full ${isUp ? 'bg-success/10 text-success' : 'bg-error/10 text-error'}`}>
          {trend}
        </div>
      </div>
      <p className="text-[10px] font-black uppercase tracking-widest text-foreground/20 mb-1">{label}</p>
      <h4 className="text-3xl font-headline font-black text-white mb-1">{value}</h4>
      <p className="text-[10px] text-foreground/40 font-bold uppercase tracking-tighter">{sub}</p>
    </div>
  );
}

function ShoppingBagIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>
    </svg>
  );
}

function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/>
    </svg>
  );
}
