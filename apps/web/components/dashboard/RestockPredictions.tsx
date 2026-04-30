'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { AlertTriangle, Zap, Package, RefreshCw, TrendingDown, Clock } from 'lucide-react';
import Link from 'next/link';

type DepletingProduct = {
  product_id: string;
  product_title: string;
  current_stock: number;
  daily_velocity: number;
  days_until_empty: number;
  store_id: string;
};

function urgency(days: number): { label: string; color: string; bg: string; border: string } {
  if (days <= 1) return { label: 'CRITICAL', color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/30' };
  if (days <= 2) return { label: 'HIGH', color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/30' };
  return { label: 'MODERATE', color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30' };
}

export default function RestockPredictions() {
  const [products, setProducts] = useState<DepletingProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastRun, setLastRun] = useState<Date | null>(null);
  const supabase = createClientComponentClient();

  const load = async () => {
    setLoading(true);
    const { data, error } = await (supabase as any).rpc('predict_stock_depletion', { p_days_threshold: 3 });
    if (!error && data) {
      setProducts(data as DepletingProduct[]);
      setLastRun(new Date());
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="rounded-[2rem] border border-white/5 bg-surface-container/20 backdrop-blur-sm overflow-hidden shadow-xl">
      {/* Header */}
      <div className="p-8 border-b border-white/5 bg-white/5 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-2xl bg-warning/10 border border-warning/20 flex items-center justify-center">
            <Zap size={18} className="text-warning" />
          </div>
          <div>
            <h3 className="font-headline font-black text-xl tracking-tight">Restock Predictions</h3>
            <p className="text-xs text-foreground/40 font-bold uppercase tracking-widest mt-0.5">
              AI Velocity Engine · {lastRun ? `Updated ${lastRun.toLocaleTimeString()}` : 'Loading...'}
            </p>
          </div>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-[10px] font-black uppercase tracking-widest text-foreground/40 disabled:opacity-40"
        >
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Body */}
      <div className="p-8">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-20 rounded-2xl bg-white/[0.02] border border-white/5 animate-pulse" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center gap-4 opacity-30">
            <Package size={48} />
            <div>
              <p className="font-black text-sm uppercase tracking-widest">All Products Healthy</p>
              <p className="text-[10px] font-bold text-foreground/40 mt-1">No products predicted to run out within 3 days</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Urgency Banner */}
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-warning/5 border border-warning/20 mb-6">
              <AlertTriangle size={16} className="text-warning flex-shrink-0" />
              <p className="text-xs font-bold text-warning">
                <span className="font-black">{products.length} product{products.length > 1 ? 's' : ''}</span> predicted to sell out within 3 days. Restock now to avoid lost sales.
              </p>
            </div>

            {products.map((p) => {
              const u = urgency(p.days_until_empty);
              const stockPct = Math.min((p.current_stock / Math.max(p.daily_velocity * 14, 1)) * 100, 100);
              return (
                <div
                  key={p.product_id}
                  className={`p-5 rounded-2xl border ${u.border} ${u.bg} hover:brightness-110 transition-all group`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${u.border} ${u.color} ${u.bg} tracking-widest uppercase`}>
                          {u.label}
                        </span>
                        <span className="text-[10px] font-bold text-foreground/30 uppercase tracking-widest flex items-center gap-1">
                          <Clock size={9} /> {p.days_until_empty <= 1 ? 'Today' : `~${Math.round(p.days_until_empty)} days`}
                        </span>
                      </div>
                      <p className="font-black text-sm tracking-tight text-white truncate">{p.product_title}</p>
                      <div className="flex items-center gap-4 mt-2">
                        <span className="text-[10px] font-bold text-foreground/40">
                          <span className="text-white font-black">{p.current_stock}</span> units left
                        </span>
                        <span className="text-[10px] font-bold text-foreground/40">
                          <span className={`${u.color} font-black`}>{p.daily_velocity}</span>/day velocity
                        </span>
                      </div>
                    </div>

                    {/* Stock level bar */}
                    <div className="flex flex-col items-end gap-2 flex-shrink-0">
                      <TrendingDown size={14} className={u.color} />
                      <div className="w-20 h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            p.days_until_empty <= 1 ? 'bg-red-500' :
                            p.days_until_empty <= 2 ? 'bg-orange-500' : 'bg-yellow-500'
                          }`}
                          style={{ width: `${stockPct}%` }}
                        />
                      </div>
                      <Link
                        href={`/dashboard/products?highlight=${p.product_id}`}
                        className="text-[9px] font-black uppercase tracking-widest text-foreground/40 hover:text-white transition-colors"
                      >
                        Update Stock →
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
