'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  Zap, 
  TrendingUp, 
  AlertTriangle, 
  Map as MapIcon, 
  Search, 
  ChevronRight,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';

export default function ProIntelligencePulse() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const supabase = createClientComponentClient();

  useEffect(() => {
    async function fetchIntel() {
      const { data: intel, error } = await supabase.rpc('get_market_intelligence');
      if (!error) setData(intel);
      setLoading(false);
    }
    fetchIntel();
  }, []);

  if (loading) return (
    <div className="h-[400px] flex flex-col items-center justify-center gap-4 text-foreground/20">
      <div className="w-12 h-12 border-4 border-accent border-t-transparent rounded-full animate-spin" />
      <span className="font-black uppercase tracking-widest text-[10px]">Syncing Market Pulse...</span>
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Intelligence Header */}
      <div className="flex items-center justify-between">
         <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-accent flex items-center justify-center shadow-lg shadow-accent/20">
               <Zap size={24} className="text-white" />
            </div>
            <div>
               <h3 className="text-xl font-headline font-black tracking-tight uppercase">Intelligence Pulse</h3>
               <p className="text-[10px] font-black tracking-widest text-foreground/40 uppercase">AI-Driven Market Analysis • Live</p>
            </div>
         </div>
         <div className="px-4 py-2 rounded-full bg-white/5 border border-white/5 backdrop-blur-md">
            <span className="text-[10px] font-black uppercase tracking-widest opacity-40">Last Updated: {new Date(data?.timestamp).toLocaleTimeString()}</span>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trending Column */}
        <div className="glass-panel p-8 rounded-[32px] border border-white/5 bg-surface-container/30">
          <div className="flex items-center gap-3 mb-8">
            <TrendingUp size={18} className="text-secondary" />
            <h4 className="font-headline font-black text-sm uppercase tracking-tight">High Conversion</h4>
          </div>
          <div className="space-y-6">
            {data?.trending?.map((item: any, i: number) => (
              <div key={i} className="group cursor-pointer">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-sm font-bold truncate max-w-[140px]">{item.title}</span>
                  <div className="flex items-center gap-1 text-success">
                    <ArrowUpRight size={14} />
                    <span className="text-[10px] font-black">{(item.conversion_rate * 100).toFixed(1)}%</span>
                  </div>
                </div>
                <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-secondary shadow-[0_0_8px_rgba(var(--secondary),0.5)] transition-all duration-1000" 
                    style={{ width: `${Math.min(item.conversion_rate * 1000, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Demand Gaps */}
        <div className="glass-panel p-8 rounded-[32px] border border-white/5 bg-surface-container/30">
          <div className="flex items-center gap-3 mb-8">
            <Search size={18} className="text-accent" />
            <h4 className="font-headline font-black text-sm uppercase tracking-tight">Search Gaps</h4>
          </div>
          <div className="space-y-4">
            {data?.demand_gap?.map((item: any, i: number) => (
              <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all cursor-pointer">
                <span className="text-xs font-black uppercase tracking-tight">{item.keyword}</span>
                <div className="px-3 py-1 rounded-full bg-accent/20 text-accent text-[10px] font-black">
                  {item.search_volume} SEARCHES
                </div>
              </div>
            ))}
            <div className="mt-6 p-4 rounded-2xl bg-accent/5 border border-accent/10 border-dashed">
               <p className="text-[10px] font-bold text-accent leading-relaxed">
                  TIP: Adding these keywords to your inventory could increase traffic by up to 22%.
               </p>
            </div>
          </div>
        </div>

        {/* Regional Pulse */}
        <div className="glass-panel p-8 rounded-[32px] border border-white/5 bg-surface-container/30">
          <div className="flex items-center gap-3 mb-8">
            <MapIcon size={18} className="text-warning" />
            <h4 className="font-headline font-black text-sm uppercase tracking-tight">Regional Pulse</h4>
          </div>
          <div className="space-y-6">
            {data?.regional_pulse?.map((item: any, i: number) => (
              <div key={i} className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center font-black text-xs">
                  {i + 1}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-bold">{item.region}</span>
                    <span className="text-[10px] font-black opacity-40">ETB {item.revenue?.toLocaleString()}</span>
                  </div>
                  <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-warning transition-all duration-1000" 
                      style={{ width: `${Math.min((item.volume / data.regional_pulse[0].volume) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* AI Strategy Banner */}
      <div className="relative rounded-[40px] bg-gradient-to-r from-secondary/10 via-accent/10 to-primary/10 p-10 border border-white/5 overflow-hidden">
         <div className="absolute top-0 right-0 p-8 opacity-5 rotate-12">
            <Sparkles size={120} />
         </div>
         <div className="flex flex-col md:flex-row items-center gap-10">
            <div className="flex-1">
               <div className="flex items-center gap-2 mb-4">
                  <Sparkles size={16} className="text-secondary" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-secondary">AI Strategy Recommendation</span>
               </div>
               <h4 className="text-2xl font-headline font-black mb-4">Focus on Addis Ababa South for Electronics.</h4>
               <p className="text-sm text-foreground/50 font-medium leading-relaxed max-w-xl">
                  Based on current search trends and delivery patterns, there is a 14% supply shortage for "Wireless Headphones" in the Bole/Kazanchis corridor. Consider reallocating inventory to Hub 01.
               </p>
            </div>
            <button className="px-8 py-4 bg-foreground text-background rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-105 transition-all shadow-xl">
               Apply Recommendation
            </button>
         </div>
      </div>
    </div>
  );
}
