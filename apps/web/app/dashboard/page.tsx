'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Database, Profile, Store } from '@adde/supabase';

export default function DashboardPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [store, setStore] = useState<Store | null>(null);
  const [loading, setLoading] = useState(true);
  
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
    <div className="p-8 space-y-8">
      {/* Welcome Card */}
      <div className="relative p-8 rounded-2xl bg-gradient-to-r from-primary/40 to-secondary/10 border border-white/10 overflow-hidden">
        <div className="relative z-10">
          <h1 className="text-3xl font-headline font-extrabold mb-2">Welcome, {profile?.display_name}!</h1>
          <p className="text-foreground/60 max-w-lg">
            Your trust score is <span className="text-accent font-bold">{profile?.trust_score}</span>. 
            {profile?.role === 'seller' 
              ? " You've had 12 sales this week. Keep up the great work!"
              : " There are 5 pending verifications and 2 active disputes requiring your attention."
            }
          </p>
        </div>
        <div className="absolute top-0 right-0 w-64 h-64 bg-accent/5 rounded-full blur-3xl -mr-20 -mt-20"></div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Active Listings" value="42" change="+3 this week" />
        <StatCard title="Total Sales" value="ETB 14,250" change="+12% from last month" />
        <StatCard title="New Messages" value="5" highlight />
        <StatCard title="Trust Rating" value="4.8/5" />
      </div>

      {/* Table Placeholder */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          <h3 className="font-headline font-bold">Recent Activity</h3>
          <button className="text-sm text-accent hover:underline">View all</button>
        </div>
        <div className="p-12 text-center text-foreground/40 italic">
          No recent activity to show. Your data will appear here as you interact with the marketplace.
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, change, highlight = false }: { title: string; value: string; change?: string; highlight?: boolean }) {
  return (
    <div className={`p-6 rounded-2xl border border-white/10 ${highlight ? 'bg-secondary/10' : 'bg-surface-container/30'}`}>
      <p className="text-xs font-bold uppercase tracking-widest text-foreground/40 mb-2">{title}</p>
      <p className="text-2xl font-headline font-extrabold mb-1">{value}</p>
      {change && <p className="text-xs text-success">{change}</p>}
    </div>
  );
}
