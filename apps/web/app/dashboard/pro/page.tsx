'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Database } from '@adde/supabase';
import {
  Zap, Crown, BarChart3, ShieldCheck, Rocket, Sparkles,
  CheckCircle2, XCircle, Loader2, AlertTriangle, RefreshCw,
  TrendingUp, Package, Calendar, ChevronRight
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

type Tier = {
  id: string;
  name: string;
  price_etb: number;
  fee_reduction_pct: number;
  listing_limit: number;
  analytics_access: boolean;
  verified_badge: boolean;
};

type MySubscription = {
  current_tier: string;
  tier_name: string;
  is_pro: boolean;
  fee_reduction_pct: number;
  listing_limit: number;
  analytics_access: boolean;
  verified_badge: boolean;
  expires_at: string | null;
};

const TIER_FEATURES: Record<string, string[]> = {
  free:  ['10 Active Listings', 'Basic Analytics', 'Standard Support', 'Manual Order Processing'],
  pro:   ['100 Active Listings', 'Market Intelligence Pulse', 'AI Demand Heatmaps', 'Verified Pro Badge', 'Priority Courier Dispatch', '20% Fee Reduction', 'Bulk Order Processing'],
  elite: ['Unlimited Listings', 'All Pro Features', 'Cross-Border Logistics', 'Dedicated Account Manager', '50% Fee Reduction', 'API Access', 'Custom Branding'],
};

const TIER_ICONS: Record<string, React.ReactNode> = {
  free:  <Package  className="h-5 w-5" />,
  pro:   <Zap      className="h-5 w-5" />,
  elite: <Crown    className="h-5 w-5" />,
};

export default function ProTierPage() {
  const supabase = createClientComponentClient<Database>();
  const [tiers, setTiers]               = useState<Tier[]>([]);
  const [mySub, setMySub]               = useState<MySubscription | null>(null);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [loadingData, setLoadingData]   = useState(true);
  const [upgrading, setUpgrading]       = useState<string | null>(null);
  const [storeId, setStoreId]           = useState<string | null>(null);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    setLoadingData(true);
    try {
      // Load tiers from DB
      const { data: tiersData, error: tiersErr } = await supabase
        .from('subscription_tiers')
        .select('*')
        .order('price_etb', { ascending: true });
      if (tiersErr) throw tiersErr;
      setTiers(tiersData || []);

      // Load current subscription via RPC
      const { data: subData, error: subErr } = await supabase.rpc('get_my_subscription');
      if (!subErr) setMySub(subData as any);

      // Load wallet balance
      const { data: wallet } = await supabase
        .from('wallets')
        .select('available_balance')
        .single();
      if (wallet) setWalletBalance(Number(wallet.available_balance));

      // Load store_id if seller
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: store } = await supabase
          .from('stores')
          .select('id')
          .eq('owner_id', user.id)
          .single();
        if (store) setStoreId(store.id);
      }
    } catch (e: any) {
      toast.error('Failed to load subscription data: ' + e.message);
    } finally {
      setLoadingData(false);
    }
  };

  const handleUpgrade = async (tierId: string) => {
    if (mySub?.current_tier === tierId) return;
    setUpgrading(tierId);
    try {
      const { data, error } = await supabase.rpc('process_subscription_payment', {
        p_tier_id: tierId,
        p_store_id: storeId ?? undefined,
      } as any);

      if (error) throw error;

      const result = data as any;
      if (result.charged > 0) {
        toast.success(`🎉 Upgraded to ${tierId.toUpperCase()}! ETB ${result.charged} deducted from wallet.`);
      } else {
        toast.success('Switched to free plan.');
      }
      await loadAll();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setUpgrading(null);
    }
  };

  if (loadingData) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-4 text-foreground/30">
          <Loader2 className="h-8 w-8 animate-spin" />
          <p className="text-sm font-bold uppercase tracking-widest">Loading Plans...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-background p-8 md:p-12 space-y-16">
      {/* Hero */}
      <div className="max-w-4xl">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/10 border border-accent/20 mb-8">
          <Zap size={14} className="text-accent animate-pulse" />
          <span className="text-[10px] font-black uppercase tracking-widest text-accent">Subscription Control Center</span>
        </div>
        <h1 className="text-5xl font-headline font-black tracking-tight leading-[1.1] mb-6">
          Intelligence that{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-secondary to-accent">
            Scales with You.
          </span>
        </h1>
        <p className="text-xl text-foreground/50 max-w-2xl leading-relaxed font-medium">
          Upgrade to unlock advanced analytics, priority logistics, and AI-driven insights — all paid directly from your ADDE wallet.
        </p>
      </div>

      {/* Current Plan Status */}
      {mySub && (
        <div className="flex flex-wrap gap-6">
          <div className="flex items-center gap-4 px-6 py-4 rounded-2xl bg-white/5 border border-white/5">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              {TIER_ICONS[mySub.current_tier] || <Package className="h-5 w-5" />}
            </div>
            <div>
              <p className="text-[10px] font-black text-foreground/30 uppercase tracking-widest">Current Plan</p>
              <p className="text-sm font-black text-foreground">{mySub.tier_name}</p>
            </div>
          </div>

          {walletBalance !== null && (
            <div className="flex items-center gap-4 px-6 py-4 rounded-2xl bg-white/5 border border-white/5">
              <div className="w-10 h-10 rounded-xl bg-secondary/10 flex items-center justify-center text-secondary">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] font-black text-foreground/30 uppercase tracking-widest">Wallet Balance</p>
                <p className="text-sm font-black text-foreground">ETB {walletBalance.toLocaleString()}</p>
              </div>
            </div>
          )}

          {mySub.expires_at && (
            <div className="flex items-center gap-4 px-6 py-4 rounded-2xl bg-white/5 border border-white/5">
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center text-accent">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] font-black text-foreground/30 uppercase tracking-widest">Renews</p>
                <p className="text-sm font-black text-foreground">
                  {format(new Date(mySub.expires_at), 'MMM d, yyyy')}
                </p>
              </div>
            </div>
          )}

          <button
            onClick={loadAll}
            className="flex items-center gap-2 px-4 py-4 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-colors text-foreground/40 hover:text-white"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Wallet Warning */}
      {walletBalance !== null && walletBalance < 199 && mySub?.current_tier === 'free' && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 max-w-2xl">
          <AlertTriangle className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-amber-300">Low Wallet Balance</p>
            <p className="text-xs text-foreground/50 mt-1">
              Top up your ADDE wallet first. Pro requires ETB 199 minimum. Go to <span className="text-primary font-bold">Settings → Wallet → Top Up</span>.
            </p>
          </div>
        </div>
      )}

      {/* Tier Cards (live from DB) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {tiers.map((tier) => {
          const isCurrent  = mySub?.current_tier === tier.id;
          const isFeatured = tier.id === 'pro';
          const isUpgrading = upgrading === tier.id;
          const canAfford  = walletBalance !== null && walletBalance >= tier.price_etb;
          const features   = TIER_FEATURES[tier.id] || [];

          return (
            <div
              key={tier.id}
              className={`relative p-8 rounded-[40px] border transition-all duration-500 ${
                isFeatured
                  ? 'bg-foreground text-background border-foreground shadow-[0_40px_100px_-20px_rgba(0,0,0,0.5)] scale-105'
                  : isCurrent
                    ? 'bg-primary/5 border-primary/30'
                    : 'bg-white/3 border-white/5 backdrop-blur-xl hover:border-white/10'
              }`}
            >
              {/* Badges */}
              {isFeatured && !isCurrent && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-accent text-white px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-widest shadow-xl">
                  Most Popular
                </div>
              )}
              {isCurrent && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-primary text-white px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-widest shadow-xl">
                  ✓ Active Plan
                </div>
              )}

              {/* Header */}
              <div className="mb-8">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center mb-4 ${isFeatured ? 'bg-accent/20 text-accent' : 'bg-foreground/5 text-foreground'}`}>
                  {TIER_ICONS[tier.id]}
                </div>
                <h3 className={`text-xl font-headline font-black ${isFeatured ? 'text-background' : 'text-foreground'}`}>
                  {tier.name}
                </h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className={`text-4xl font-headline font-black ${isFeatured ? 'text-background' : 'text-foreground'}`}>
                    {tier.price_etb === 0 ? 'Free' : `ETB ${tier.price_etb.toLocaleString()}`}
                  </span>
                  {tier.price_etb > 0 && (
                    <span className="text-sm font-bold opacity-50">/month</span>
                  )}
                </div>
                {tier.fee_reduction_pct > 0 && (
                  <p className={`mt-2 text-xs font-bold ${isFeatured ? 'text-accent' : 'text-secondary'}`}>
                    {tier.fee_reduction_pct}% platform fee discount
                  </p>
                )}
              </div>

              {/* Features */}
              <div className="space-y-3 mb-10">
                {features.map((f, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <CheckCircle2 size={16} className={isFeatured ? 'text-accent' : 'text-secondary flex-shrink-0'} />
                    <span className={`text-sm font-bold ${isFeatured ? 'text-background/80' : 'text-foreground/70'}`}>{f}</span>
                  </div>
                ))}
              </div>

              {/* CTA Button */}
              <button
                onClick={() => handleUpgrade(tier.id)}
                disabled={isCurrent || isUpgrading || (tier.price_etb > 0 && !canAfford)}
                className={`w-full py-4 rounded-2xl font-black text-sm uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${
                  isCurrent
                    ? 'bg-primary/10 text-primary cursor-default'
                    : tier.price_etb > 0 && !canAfford
                      ? 'bg-foreground/5 text-foreground/20 cursor-not-allowed'
                      : isFeatured
                        ? 'bg-accent text-white hover:scale-[0.98] shadow-2xl shadow-accent/40'
                        : 'bg-foreground text-background hover:scale-[0.98]'
                }`}
              >
                {isUpgrading ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Processing...</>
                ) : isCurrent ? (
                  'Current Plan'
                ) : tier.id === 'free' ? (
                  'Downgrade to Free'
                ) : tier.price_etb > 0 && !canAfford ? (
                  'Insufficient Balance'
                ) : (
                  <>Upgrade to {tier.name} <ChevronRight className="h-4 w-4" /></>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Feature Highlights */}
      <div className="space-y-12 py-8">
        <div className="text-center space-y-3">
          <h2 className="text-4xl font-headline font-black tracking-tight">The Pro Advantage</h2>
          <p className="text-foreground/40 font-medium">Why top merchants choose ADDE Pro & Elite.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { icon: <BarChart3 className="text-secondary" />, title: 'Market Pulse', desc: 'Real-time trend analysis and demand prediction for your niche.' },
            { icon: <ShieldCheck className="text-accent" />,  title: 'Trust Signal',  desc: 'Pro Badge increases customer conversion rates by up to 40%.' },
            { icon: <Rocket className="text-emerald-400" />,  title: 'Priority Fleet', desc: 'Pro orders assigned to top-rated couriers with 15% faster delivery.' },
            { icon: <Sparkles className="text-amber-400" />,  title: 'AI Automation', desc: 'Automated inventory restocking alerts and customer segmenting.' },
          ].map((f, i) => (
            <div key={i} className="p-8 rounded-[32px] border border-white/5 bg-white/[0.02] hover:bg-white/[0.05] transition-all">
              <div className="w-12 h-12 rounded-2xl bg-foreground/5 flex items-center justify-center mb-6">{f.icon}</div>
              <h4 className="text-lg font-bold mb-2">{f.title}</h4>
              <p className="text-sm text-foreground/40 leading-relaxed font-medium">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
