'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Database } from '@adde/supabase';
import { 
  AlertTriangle, 
  MessageSquare, 
  Scale, 
  User, 
  Store as StoreIcon,
  CheckCircle2,
  XCircle,
  MoreHorizontal
} from 'lucide-react';

export default function DisputesPage() {
  const [disputes, setDisputes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const supabase = createClientComponentClient<Database>();

  useEffect(() => {
    async function loadDisputes() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data: profileData } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single();

      if (profileData?.role !== 'admin') {
        setLoading(false);
        return;
      }

      const { data: disputesData } = await supabase
        .from('disputes')
        .select(`
          *,
          orders (*),
          profiles:buyer_id (display_name, phone, trust_score)
        `)
        .order('created_at', { ascending: false });
      
      if (disputesData) setDisputes(disputesData);
      setLoading(false);
    }

    loadDisputes();
  }, []);

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-headline font-extrabold mb-2">Dispute Resolution</h1>
          <p className="text-foreground/60">Settle conflicts between buyers and sellers to maintain marketplace integrity.</p>
        </div>
        <div className="flex gap-4">
          <StatBox label="Active Disputes" value={disputes.filter(d => d.status === 'open').length} color="text-warning" />
          <StatBox label="Avg. Resolution" value="2.4 Days" color="text-accent" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {loading ? (
          <div className="p-20 text-center"><div className="inline-block w-8 h-8 border-4 border-secondary border-t-transparent rounded-full animate-spin"></div></div>
        ) : disputes.length === 0 ? (
          <div className="glass-panel p-20 text-center rounded-2xl">
            <Scale className="mx-auto text-foreground/10 mb-4" size={64} />
            <h3 className="text-xl font-headline font-bold">No Active Disputes</h3>
            <p className="text-foreground/40 mt-2">The marketplace is operating smoothly.</p>
          </div>
        ) : (
          disputes.map((dispute) => (
            <div key={dispute.id} className="glass-panel overflow-hidden rounded-2xl border-l-4 border-warning">
              <div className="p-6 flex flex-col md:flex-row gap-8">
                {/* Dispute Info */}
                <div className="flex-1 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-warning">
                      <AlertTriangle size={18} />
                      <span className="text-xs font-bold uppercase tracking-widest">Active Dispute</span>
                    </div>
                    <span className="text-xs text-foreground/40 font-mono">ID: {dispute.id.slice(0, 8)}</span>
                  </div>

                  <div>
                    <h3 className="text-xl font-headline font-bold mb-1">{dispute.reason}</h3>
                    <p className="text-sm text-foreground/60 leading-relaxed">
                      {dispute.description || 'No detailed description provided.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-2">
                    <PartyCard 
                      type="Buyer" 
                      name={dispute.profiles.display_name} 
                      trust={dispute.profiles.trust_score} 
                      icon={<User size={14} />} 
                    />
                    <div className="flex items-center text-foreground/20 italic text-sm">vs</div>
                    <PartyCard 
                      type="Seller" 
                      name={`Store ID: ${dispute.orders.store_id.slice(0, 8)}`} 
                      trust={40} 
                      icon={<StoreIcon size={14} />} 
                    />
                  </div>
                </div>

                {/* Case Actions */}
                <div className="w-full md:w-72 bg-white/5 p-6 rounded-xl border border-white/5 space-y-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-foreground/40">Evidence / Attachments</span>
                    <span className="text-[10px] font-bold text-accent">3 FILES</span>
                  </div>
                  
                  <div className="flex gap-2 h-16">
                    <div className="flex-1 bg-surface-high rounded-lg border border-white/5 flex items-center justify-center text-xs text-foreground/40 italic">IMG</div>
                    <div className="flex-1 bg-surface-high rounded-lg border border-white/5 flex items-center justify-center text-xs text-foreground/40 italic">DOC</div>
                    <div className="flex-1 bg-surface-high rounded-lg border border-white/5 flex items-center justify-center text-xs text-foreground/40 italic">IMG</div>
                  </div>

                  <div className="space-y-2 pt-4">
                    <button className="w-full bg-secondary text-white py-3 rounded-lg font-headline font-bold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-opacity">
                      <Scale size={16} />
                      Issue Resolution
                    </button>
                    <button className="w-full bg-white/5 text-foreground/60 py-3 rounded-lg font-headline font-bold text-sm flex items-center justify-center gap-2 hover:bg-white/10 transition-all">
                      <MessageSquare size={16} />
                      Chat with Parties
                    </button>
                  </div>
                </div>
              </div>
              
              {/* Timeline / Footer */}
              <div className="bg-white/5 px-6 py-3 flex items-center justify-between border-t border-white/5">
                <span className="text-xs text-foreground/40">Case opened on {new Date(dispute.created_at).toLocaleDateString()}</span>
                <div className="flex items-center gap-4">
                  <button className="text-xs text-foreground/40 hover:text-white transition-colors">Mark as Spam</button>
                  <button className="text-xs text-foreground/40 hover:text-white transition-colors">Escalate to Legal</button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function StatBox({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className="glass-panel px-6 py-3 rounded-xl border border-white/10">
      <p className="text-[10px] font-bold uppercase tracking-widest text-foreground/40 mb-1">{label}</p>
      <p className={`text-xl font-headline font-extrabold ${color}`}>{value}</p>
    </div>
  );
}

function PartyCard({ type, name, trust, icon }: { type: string; name: string; trust: number; icon: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 bg-surface-container/50 border border-white/5 px-4 py-2 rounded-xl">
      <div className="w-8 h-8 rounded-lg bg-surface-high flex items-center justify-center text-foreground/40">
        {icon}
      </div>
      <div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-foreground/40">{type}</span>
          <span className="text-[10px] text-accent font-bold">TRUST {trust}</span>
        </div>
        <p className="text-sm font-bold text-white/90">{name}</p>
      </div>
    </div>
  );
}
