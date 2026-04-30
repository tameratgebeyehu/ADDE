'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Database, Profile, Store } from '@adde/supabase';
import { 
  ShieldCheck, 
  UserCheck, 
  UserX, 
  FileText, 
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  XCircle
} from 'lucide-react';

export default function VerificationPage() {
  const [pendingSellers, setPendingSellers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const supabase = createClientComponentClient<Database>();

  useEffect(() => {
    async function loadPendingSellers() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // Check if user is admin
      const { data: profileData } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single();

      if (profileData?.role !== 'admin') {
        setLoading(false);
        return;
      }

      // Fetch stores where is_verified is false, or profiles wanting to become sellers
      // For MVP, we'll look for unverified stores
      const { data: storesData } = await supabase
        .from('stores')
        .select(`
          *,
          profiles:owner_id (display_name, phone, trust_score)
        `)
        .eq('is_verified', false)
        .order('created_at', { ascending: true });
      
      if (storesData) setPendingSellers(storesData);
      setLoading(false);
    }

    loadPendingSellers();
  }, []);

  const handleVerify = async (storeId: string, profileId: string, approve: boolean) => {
    if (approve) {
      // 1. Verify the store
      await supabase.from('stores').update({ is_verified: true }).eq('id', storeId);
      // 2. Upgrade user role and trust score
      await supabase.from('profiles').update({ 
        role: 'seller',
        trust_score: 50 // Boost score on verification
      }).eq('id', profileId);
    } else {
      // Reject - could delete the store entry or flag it
      await supabase.from('stores').update({ description: 'REJECTED: ' + new Date().toISOString() }).eq('id', storeId);
    }
    
    window.location.reload();
  };

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="inline-block w-8 h-8 border-4 border-secondary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-headline font-extrabold mb-2">Verification Queue</h1>
          <p className="text-foreground/60">Review and approve new sellers on the ADDE platform.</p>
        </div>
        <div className="bg-surface-container px-4 py-2 rounded-xl border border-white/10 flex items-center gap-2">
          <ShieldCheck className="text-accent" size={20} />
          <span className="text-sm font-bold">{pendingSellers.length} PENDING REQUESTS</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {pendingSellers.length === 0 ? (
          <div className="glass-panel p-20 text-center rounded-2xl">
            <CheckCircle2 className="mx-auto text-success/20 mb-4" size={64} />
            <h3 className="text-xl font-headline font-bold">Queue is Empty</h3>
            <p className="text-foreground/40 mt-2">All sellers have been verified. Good job!</p>
          </div>
        ) : (
          pendingSellers.map((seller) => (
            <div key={seller.id} className="glass-panel p-6 rounded-2xl flex flex-col md:flex-row gap-8 items-start hover:border-accent/20 transition-colors">
              {/* Seller Info */}
              <div className="flex-1 space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-surface-high flex items-center justify-center border border-white/10">
                    {seller.profiles.display_name[0]}
                  </div>
                  <div>
                    <h3 className="text-xl font-headline font-bold">{seller.name}</h3>
                    <p className="text-sm text-foreground/40">Owner: {seller.profiles.display_name} • {seller.profiles.phone}</p>
                  </div>
                </div>
                
                <div className="p-4 bg-white/5 rounded-xl border border-white/5">
                  <p className="text-xs font-bold uppercase tracking-widest text-foreground/40 mb-2">Description / Application</p>
                  <p className="text-sm text-foreground/80 leading-relaxed">
                    {seller.description || 'No description provided.'}
                  </p>
                </div>

                <div className="flex gap-4">
                  <Badge label={`Trust Score: ${seller.profiles.trust_score}`} />
                  <Badge label="New Application" color="bg-accent/10 text-accent" />
                </div>
              </div>

              {/* Documents Placeholder */}
              <div className="w-full md:w-64 space-y-4">
                <p className="text-xs font-bold uppercase tracking-widest text-foreground/40">Submitted Docs</p>
                <div className="space-y-2">
                  <DocLink label="Business License" />
                  <DocLink label="National ID / Kebele" />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="w-full md:w-auto flex md:flex-col gap-3">
                <button 
                  onClick={() => handleVerify(seller.id, seller.owner_id, true)}
                  className="flex-1 md:w-40 bg-success text-white py-3 rounded-xl font-headline font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
                >
                  <UserCheck size={18} />
                  Approve
                </button>
                <button 
                  onClick={() => handleVerify(seller.id, seller.owner_id, false)}
                  className="flex-1 md:w-40 bg-error/10 text-error border border-error/20 py-3 rounded-xl font-headline font-bold flex items-center justify-center gap-2 hover:bg-error/20 transition-all"
                >
                  <UserX size={18} />
                  Reject
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function Badge({ label, color = "bg-white/5 text-foreground/60" }: { label: string; color?: string }) {
  return (
    <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${color}`}>
      {label}
    </span>
  );
}

function DocLink({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-between p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-colors cursor-pointer group">
      <div className="flex items-center gap-2">
        <FileText className="text-foreground/40" size={16} />
        <span className="text-xs font-medium">{label}</span>
      </div>
      <ExternalLink className="text-foreground/20 group-hover:text-accent transition-colors" size={14} />
    </div>
  );
}
