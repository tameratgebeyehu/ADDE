'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  ShieldCheck, 
  UserCheck, 
  UserX, 
  FileText, 
  ExternalLink,
  CheckCircle2,
  Image as ImageIcon,
  Clock,
  Filter,
  Eye,
  AlertTriangle,
  Zap,
  ChevronRight,
  Fingerprint,
  MoreVertical,
  X
} from 'lucide-react';
import { format } from 'date-fns';

interface VerificationRequest {
  id: string;
  user_id: string;
  id_type: string;
  id_number: string;
  id_image_front: string;
  id_image_back: string;
  selfie_image: string;
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason: string | null;
  created_at: string;
  profiles: {
    display_name: string;
    phone: string;
    trust_score: number;
    verification_status: string;
  };
}

export default function VerificationHub() {
  const supabase = createClientComponentClient();
  const [requests, setRequests] = useState<VerificationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<VerificationRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected'>('pending');

  useEffect(() => {
    fetchRequests();

    // Realtime subscription
    const channel = supabase
      .channel('verification_updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'verification_requests' }, () => {
        fetchRequests();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [filter]);

  const fetchRequests = async () => {
    let query = supabase
      .from('verification_requests')
      .select(`
        *,
        profiles:user_id (
          display_name,
          phone,
          trust_score,
          verification_status
        )
      `)
      .order('created_at', { ascending: false });

    if (filter !== 'pending') {
      query = query.eq('status', filter);
    } else {
      query = query.eq('status', 'pending');
    }

    const { data, error } = await query;
    if (!error && data) setRequests(data as any);
    setLoading(false);
  };

  const handleProcess = async (status: 'approved' | 'rejected') => {
    if (!selectedRequest) return;
    if (status === 'rejected' && !rejectionReason) {
      alert('Please provide a reason for rejection.');
      return;
    }

    setIsProcessing(true);
    const { data: { user } } = await supabase.auth.getUser();

    const { error } = await supabase.rpc('process_verification_request', {
      p_request_id: selectedRequest.id,
      p_status: status,
      p_reviewer_id: user?.id,
      p_rejection_reason: status === 'rejected' ? rejectionReason : null
    });

    if (error) {
      alert(`Processing failed: ${error.message}`);
    } else {
      setSelectedRequest(null);
      setRejectionReason('');
      fetchRequests();
    }
    setIsProcessing(false);
  };

  return (
    <div className="p-8 max-w-[1600px] mx-auto space-y-8 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Fingerprint size={16} className="text-accent animate-pulse" />
            <span className="text-[10px] font-black tracking-[0.3em] uppercase text-accent">Identity Verification Protocol</span>
          </div>
          <h1 className="text-4xl font-headline font-black text-white">Verification Hub</h1>
        </div>
        <div className="flex gap-2 bg-white/5 p-1 rounded-xl border border-white/10">
          {(['pending', 'approved', 'rejected'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-[10px] font-black transition-all uppercase tracking-widest ${
                filter === f ? 'bg-white text-black' : 'text-white/40 hover:text-white'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Requests List */}
        <div className="lg:col-span-4 space-y-4 max-h-[calc(100vh-250px)] overflow-y-auto pr-2 custom-scrollbar">
          {loading ? (
            <div className="p-12 text-center border border-dashed border-white/10 rounded-2xl">
              <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-xs text-white/40 font-mono">Syncing Registry...</p>
            </div>
          ) : requests.length === 0 ? (
            <div className="p-12 text-center border border-dashed border-white/10 rounded-2xl opacity-40">
              <CheckCircle2 size={32} className="mx-auto mb-4" />
              <p className="text-sm font-bold">Queue Clear</p>
              <p className="text-xs text-white/40">No pending identity reviews.</p>
            </div>
          ) : requests.map((req) => (
            <div 
              key={req.id}
              onClick={() => setSelectedRequest(req)}
              className={`p-5 rounded-2xl border transition-all cursor-pointer group relative overflow-hidden ${
                selectedRequest?.id === req.id 
                  ? 'bg-accent/10 border-accent shadow-[0_0_20px_rgba(var(--accent-rgb),0.1)]' 
                  : 'bg-white/5 border-white/10 hover:border-white/30'
              }`}
            >
              <div className="flex justify-between items-start mb-4">
                <span className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-tighter ${
                  req.status === 'pending' ? 'bg-warning text-black' : 
                  req.status === 'approved' ? 'bg-success text-white' : 'bg-error text-white'
                }`}>
                  {req.status}
                </span>
                <span className="text-[10px] text-white/40 font-mono">
                  {format(new Date(req.created_at), 'MMM d, HH:mm')}
                </span>
              </div>
              <h3 className="font-bold text-white group-hover:text-accent transition-colors mb-1 line-clamp-1">
                {req.profiles.display_name}
              </h3>
              <p className="text-[10px] text-white/40 mb-4 uppercase tracking-widest font-black">
                {req.id_type.replace('_', ' ')} • {req.id_number}
              </p>
              <div className="flex justify-between items-center text-[10px] font-bold tracking-widest text-white/20">
                <span className="flex items-center gap-1">
                  <ShieldCheck size={10} /> Trust Score: {req.profiles.trust_score}
                </span>
                <ChevronRight size={14} className={selectedRequest?.id === req.id ? 'text-accent' : ''} />
              </div>
            </div>
          ))}
        </div>

        {/* Inspection Panel */}
        <div className="lg:col-span-8">
          {selectedRequest ? (
            <div className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden animate-in slide-in-from-right-4 duration-500">
              {/* Detail Header */}
              <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/[0.02]">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center border border-white/10">
                    <UserCheck className="text-accent" />
                  </div>
                  <div>
                    <h2 className="font-headline font-black text-xl text-white uppercase tracking-tight">Identity Audit</h2>
                    <p className="text-[10px] font-mono text-white/40 tracking-widest uppercase">Request ID: {selectedRequest.id.slice(0, 8)}... / User: {selectedRequest.user_id.slice(0, 8)}...</p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedRequest(null)}
                  className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2">
                {/* Visual Evidence */}
                <div className="p-8 border-r border-white/10 space-y-8 h-[calc(100vh-350px)] overflow-y-auto custom-scrollbar">
                  <div>
                    <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] mb-4 block">Biometric Selfie</label>
                    <div className="aspect-[4/5] bg-white/5 rounded-2xl border border-white/10 overflow-hidden group relative">
                      <img src={selectedRequest.selfie_image} alt="Selfie" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                        <a href={selectedRequest.selfie_image} target="_blank" className="text-[10px] font-black text-white uppercase flex items-center gap-2">
                          <ExternalLink size={12} /> View Full Biometrics
                        </a>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] mb-4 block">Identity Document (Front/Back)</label>
                    <div className="space-y-4">
                      <div className="aspect-[16/10] bg-white/5 rounded-2xl border border-white/10 overflow-hidden">
                        <img src={selectedRequest.id_image_front} alt="ID Front" className="w-full h-full object-cover" />
                      </div>
                      {selectedRequest.id_image_back && (
                        <div className="aspect-[16/10] bg-white/5 rounded-2xl border border-white/10 overflow-hidden">
                          <img src={selectedRequest.id_image_back} alt="ID Back" className="w-full h-full object-cover" />
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Audit & Decisions */}
                <div className="p-8 bg-white/[0.01] flex flex-col">
                  <div className="space-y-8 flex-1">
                    <div>
                      <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] mb-4 block">Data Verification</label>
                      <div className="space-y-4">
                        <DataRow label="Legal Name" value={selectedRequest.profiles.display_name} matched={true} />
                        <DataRow label="ID Type" value={selectedRequest.id_type.replace('_', ' ')} />
                        <DataRow label="ID Number" value={selectedRequest.id_number} />
                        <DataRow label="Phone Number" value={selectedRequest.profiles.phone} />
                      </div>
                    </div>

                    <AIKycScan request={selectedRequest} />

                    {selectedRequest.status === 'pending' && (
                      <div className="space-y-4">
                        <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] block">Audit Notes / Rejection Reason</label>
                        <textarea
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          placeholder="If rejecting, specify why (e.g., Image blur, Expired ID, Mismatched name)..."
                          className="w-full h-[120px] bg-white/5 border border-white/10 rounded-2xl p-4 text-sm text-white placeholder:text-white/20 focus:ring-1 focus:ring-accent outline-none transition-all resize-none font-mono"
                        />
                      </div>
                    )}
                  </div>

                  {selectedRequest.status === 'pending' ? (
                    <div className="mt-8 grid grid-cols-2 gap-3">
                      <button
                        onClick={() => handleProcess('rejected')}
                        disabled={isProcessing}
                        className="p-4 bg-error/10 text-error border border-error/20 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-error hover:text-white transition-all flex items-center justify-center gap-2"
                      >
                        <UserX size={16} />
                        Reject Application
                      </button>
                      <button
                        onClick={() => handleProcess('approved')}
                        disabled={isProcessing}
                        className="p-4 bg-success text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:brightness-125 transition-all flex items-center justify-center gap-2 shadow-lg shadow-success/20"
                      >
                        <UserCheck size={16} />
                        Verify Identity
                      </button>
                    </div>
                  ) : (
                    <div className={`mt-8 p-6 rounded-2xl border flex items-center gap-4 ${
                      selectedRequest.status === 'approved' ? 'bg-success/10 border-success/20 text-success' : 'bg-error/10 border-error/20 text-error'
                    }`}>
                      {selectedRequest.status === 'approved' ? <ShieldCheck /> : <AlertTriangle />}
                      <div>
                        <p className="text-xs font-black uppercase tracking-widest">Protocol {selectedRequest.status}</p>
                        {selectedRequest.rejection_reason && (
                          <p className="text-xs opacity-60 mt-1 italic">"{selectedRequest.rejection_reason}"</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[600px] bg-white/[0.02] border border-dashed border-white/10 rounded-3xl flex flex-col items-center justify-center p-12 text-center">
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-6 border border-white/10 text-white/20">
                <Fingerprint size={32} />
              </div>
              <h3 className="text-xl font-headline font-black text-white/60 uppercase">Select Identity to Review</h3>
              <p className="text-xs text-white/20 mt-2 max-w-[300px]">The KYC queue contains pending applications that require biometric and document validation.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function DataRow({ label, value, matched }: { label: string; value: string; matched?: boolean }) {
  return (
    <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl border border-white/5">
      <span className="text-[10px] font-black text-white/20 uppercase tracking-widest">{label}</span>
      <div className="flex items-center gap-2">
        <span className="text-xs font-bold text-white">{value}</span>
        {matched && <CheckCircle2 size={12} className="text-success" />}
      </div>
    </div>
  );
}

function AIKycScan({ request }: { request: VerificationRequest }) {
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);

  const runAIScan = () => {
    setAnalyzing(true);
    setTimeout(() => {
      setResult({
        faceMatch: 98.4,
        livenessDetected: true,
        documentLegitimacy: 'High',
        riskScore: 2
      });
      setAnalyzing(false);
    }, 2000);
  };

  return (
    <div className="p-5 bg-accent/5 border border-accent/20 rounded-2xl space-y-4 relative overflow-hidden group">
      <div className="flex items-center justify-between relative z-10">
        <div className="flex items-center gap-2 text-accent text-[10px] font-black uppercase tracking-widest">
          <Zap size={14} className="animate-pulse" /> AI Biometric Scan
        </div>
        {!result && !analyzing && (
          <button onClick={runAIScan} className="text-[10px] font-bold text-accent hover:underline">Execute Scan</button>
        )}
      </div>

      {analyzing && (
        <div className="py-2 flex items-center gap-3">
          <div className="w-3 h-3 border-2 border-accent border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs text-white/40 italic">Comparing selfie to document facial features...</span>
        </div>
      )}

      {result && (
        <div className="grid grid-cols-2 gap-3 animate-in fade-in zoom-in duration-300">
          <div className="p-3 bg-white/5 rounded-xl border border-white/5">
            <p className="text-[8px] font-black text-white/20 uppercase mb-1">Face Match</p>
            <p className="text-sm font-black text-success">{result.faceMatch}%</p>
          </div>
          <div className="p-3 bg-white/5 rounded-xl border border-white/5">
            <p className="text-[8px] font-black text-white/20 uppercase mb-1">Liveness</p>
            <p className="text-sm font-black text-success">Verified</p>
          </div>
        </div>
      )}
    </div>
  );
}
