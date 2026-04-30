'use client';

import { useState, useEffect } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { TrendingUp, TrendingDown, Zap, Info, BarChart3, ArrowRight } from 'lucide-react';

interface SmartPricingToolProps {
  productId: string;
  onApply: (newPrice: number) => void;
}

export default function SmartPricingTool({ productId, onApply }: SmartPricingToolProps) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const supabase = createClientComponentClient();

  useEffect(() => {
    async function getRecommendation() {
      const { data: recommendation, error } = await supabase.rpc('get_smart_pricing_recommendation', { 
        p_product_id: productId 
      });
      if (recommendation) setData(recommendation);
      setLoading(false);
    }
    getRecommendation();
  }, [productId]);

  if (loading) return <div className="p-6 glass-panel rounded-3xl animate-pulse bg-white/5 border border-white/5 h-40" />;
  if (!data) return null;

  const isIncrease = data.recommended_price > data.current_price;

  return (
    <div className="glass-panel p-8 rounded-[40px] border border-white/5 bg-gradient-to-br from-surface-container/40 to-transparent relative overflow-hidden group">
      {/* Background Glow */}
      <div className="absolute -top-20 -right-20 w-64 h-64 bg-accent/5 blur-[100px] rounded-full group-hover:bg-accent/10 transition-all duration-700" />
      
      <div className="relative z-10">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-2xl bg-accent/10 text-accent border border-accent/20">
            <Zap size={18} />
          </div>
          <div>
            <h3 className="font-headline font-black text-white text-sm uppercase tracking-tight">AI Smart Pricing</h3>
            <p className="text-[10px] text-foreground/40 font-bold uppercase tracking-widest">Powered by ADDE Intelligence</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <div className="flex items-center gap-4">
               <div className="flex-1">
                  <p className="text-[10px] font-black text-foreground/30 uppercase tracking-widest mb-1">Current Price</p>
                  <p className="text-xl font-headline font-bold text-white/50">ETB {data.current_price.toLocaleString()}</p>
               </div>
               <ArrowRight className="text-foreground/20" size={20} />
               <div className="flex-1">
                  <p className="text-[10px] font-black text-accent uppercase tracking-widest mb-1">Recommended</p>
                  <p className="text-3xl font-headline font-black text-accent">ETB {data.recommended_price.toLocaleString()}</p>
               </div>
            </div>

            <div className="flex items-center gap-3 p-4 rounded-2xl bg-white/[0.03] border border-white/5">
               {isIncrease ? <TrendingUp size={16} className="text-success" /> : <TrendingDown size={16} className="text-warning" />}
               <p className="text-xs text-foreground/60 leading-relaxed font-medium">
                 {data.reasoning}
               </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
               <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                  <div className="flex items-center gap-2 text-foreground/30 mb-2">
                     <BarChart3 size={12} />
                     <span className="text-[9px] font-black uppercase tracking-widest">Market Avg</span>
                  </div>
                  <p className="text-sm font-headline font-black text-white">ETB {data.market_avg.toLocaleString()}</p>
               </div>
               <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                  <div className="flex items-center gap-2 text-foreground/30 mb-2">
                     <TrendingUp size={12} />
                     <span className="text-[9px] font-black uppercase tracking-widest">Demand Score</span>
                  </div>
                  <p className="text-sm font-headline font-black text-white">{(data.demand_score * 10).toFixed(1)}/10</p>
               </div>
            </div>

            <button 
              onClick={() => onApply(data.recommended_price)}
              className="w-full py-4 rounded-2xl bg-white text-black font-headline font-black text-sm uppercase tracking-widest hover:bg-accent hover:text-white transition-all shadow-xl shadow-white/5"
            >
              Apply Optimization
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
