'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  DollarSign, 
  CheckCircle2, 
  Clock, 
  X,
  CreditCard,
  ArrowUpRight,
  ArrowDownLeft,
  AlertCircle,
  FileText,
  ShieldCheck
} from 'lucide-react';
import { format } from 'date-fns';

interface FinancialRequest {
  id: string;
  user_id: string;
  type: 'topup' | 'withdrawal';
  amount: number;
  reference_id: string | null;
  receipt_image: string | null;
  destination_account: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'processing' | 'paid';
  admin_notes: string | null;
  created_at: string;
  profiles: {
    display_name: string;
    phone: string;
    trust_score: number;
  };
}

export default function FinancialQueue() {
  const supabase = createClientComponentClient();
  const [requests, setRequests] = useState<FinancialRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<FinancialRequest | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [filter, setFilter] = useState<'pending' | 'requested' | 'history'>('pending');

  useEffect(() => {
    fetchRequests();

    // Realtime subscription
    const channel = supabase
      .channel('finance_updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'financial_requests' }, () => {
        fetchRequests();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [filter]);

  const fetchRequests = async () => {
    let query = supabase
      .from('financial_requests')
      .select(`
        *,
        profiles:user_id (
          display_name,
          phone,
          trust_score
        )
      `)
      .order('created_at', { ascending: false });

    if (filter === 'pending') {
      query = query.in('status', ['pending']); // Top-ups
    } else if (filter === 'requested') {
      query = query.in('status', ['requested']); // Withdrawals
    } else {
      query = query.in('status', ['approved', 'rejected', 'paid']);
    }

    const { data, error } = await query;
    if (!error && data) setRequests(data as any);
    setLoading(false);
  };

  const handleProcess = async (status: 'approved' | 'rejected' | 'paid') => {
    if (!selectedRequest) return;
    if (status === 'rejected' && !adminNotes) {
      alert('Please provide a reason for rejection in the notes.');
      return;
    }

    setIsProcessing(true);

    const { error } = await supabase.rpc('process_financial_request', {
      p_request_id: selectedRequest.id,
      p_status: status,
      p_notes: adminNotes || null
    });

    if (error) {
      alert(`Processing failed: ${error.message}`);
    } else {
      setSelectedRequest(null);
      setAdminNotes('');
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
            <DollarSign size={16} className="text-[#B38728] animate-pulse" />
            <span className="text-[10px] font-black tracking-[0.3em] uppercase text-[#B38728]">Financial Ledger</span>
          </div>
          <h1 className="text-4xl font-headline font-black text-white">Escrow Control Center</h1>
        </div>
        <div className="flex gap-2 bg-white/5 p-1 rounded-xl border border-white/10">
          <FilterButton active={filter === 'pending'} onClick={() => setFilter('pending')} label="Pending Top-ups" />
          <FilterButton active={filter === 'requested'} onClick={() => setFilter('requested')} label="Withdrawals" />
          <FilterButton active={filter === 'history'} onClick={() => setFilter('history')} label="History" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Requests List */}
        <div className="lg:col-span-4 space-y-4 max-h-[calc(100vh-250px)] overflow-y-auto pr-2 custom-scrollbar">
          {loading ? (
            <div className="p-12 text-center border border-dashed border-white/10 rounded-2xl">
              <div className="w-8 h-8 border-2 border-[#B38728] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-xs text-white/40 font-mono">Syncing Ledger...</p>
            </div>
          ) : requests.length === 0 ? (
            <div className="p-12 text-center border border-dashed border-white/10 rounded-2xl opacity-40">
              <CheckCircle2 size={32} className="mx-auto mb-4" />
              <p className="text-sm font-bold">Queue Clear</p>
              <p className="text-xs text-white/40">No pending financial transactions.</p>
            </div>
          ) : requests.map((req) => (
            <div 
              key={req.id}
              onClick={() => setSelectedRequest(req)}
              className={`p-5 rounded-2xl border transition-all cursor-pointer group relative overflow-hidden ${
                selectedRequest?.id === req.id 
                  ? 'bg-[#B38728]/10 border-[#B38728] shadow-[0_0_20px_rgba(179,135,40,0.1)]' 
                  : 'bg-white/5 border-white/10 hover:border-white/30'
              }`}
            >
              <div className="flex justify-between items-start mb-4">
                <span className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-tighter flex items-center gap-1 ${
                  req.type === 'topup' ? 'bg-[#2B8A3E] text-white' : 'bg-[#E67700] text-white'
                }`}>
                  {req.type === 'topup' ? <ArrowDownLeft size={10} /> : <ArrowUpRight size={10} />}
                  {req.type}
                </span>
                <span className="text-[10px] text-white/40 font-mono">
                  {format(new Date(req.created_at), 'MMM d, HH:mm')}
                </span>
              </div>
              <div className="flex justify-between items-end mb-1">
                <h3 className="font-bold text-white group-hover:text-[#B38728] transition-colors line-clamp-1">
                  {req.profiles.display_name}
                </h3>
                <span className="font-headline font-black text-lg text-white">
                  ETB {req.amount.toLocaleString()}
                </span>
              </div>
              <p className="text-[10px] text-white/40 mb-4 uppercase tracking-widest font-black">
                Status: {req.status}
              </p>
            </div>
          ))}
        </div>

        {/* Inspection Panel */}
        <div className="lg:col-span-8">
          {selectedRequest ? (
            <div className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden animate-in slide-in-from-right-4 duration-500">
              <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/[0.02]">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center border border-white/10">
                    <CreditCard className="text-[#B38728]" />
                  </div>
                  <div>
                    <h2 className="font-headline font-black text-xl text-white uppercase tracking-tight">Transaction Audit</h2>
                    <p className="text-[10px] font-mono text-white/40 tracking-widest uppercase">TXN ID: {selectedRequest.id}</p>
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
                {/* User & Request Info */}
                <div className="p-8 border-r border-white/10 space-y-8">
                  <div>
                    <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] mb-4 block">Request Details</label>
                    <div className="space-y-4">
                      <DataRow label="Action" value={selectedRequest.type.toUpperCase()} />
                      <DataRow label="Amount Requested" value={`ETB ${selectedRequest.amount.toLocaleString()}`} highlight />
                      <DataRow label="User Name" value={selectedRequest.profiles.display_name} />
                      <DataRow label="Phone Number" value={selectedRequest.profiles.phone} />
                      <DataRow label="Trust Score" value={selectedRequest.profiles.trust_score.toString()} />
                    </div>
                  </div>

                  {selectedRequest.type === 'topup' && (
                    <div className="p-5 bg-[#B38728]/10 border border-[#B38728]/20 rounded-2xl">
                      <div className="flex items-center gap-2 text-[#B38728] text-[10px] font-black uppercase tracking-widest mb-3">
                        <ShieldCheck size={14} /> Verification Required
                      </div>
                      <p className="text-xs text-white/60 mb-2">Check your official ADDE Telebirr/CBE account. Did you receive a transfer with this reference?</p>
                      <div className="bg-black/20 p-3 rounded-lg border border-white/10 font-mono text-white font-bold text-center text-lg tracking-widest">
                        {selectedRequest.reference_id || 'NO REFERENCE PROVIDED'}
                      </div>
                    </div>
                  )}

                  {selectedRequest.type === 'withdrawal' && (
                    <div className="p-5 bg-[#E67700]/10 border border-[#E67700]/20 rounded-2xl">
                      <div className="flex items-center gap-2 text-[#E67700] text-[10px] font-black uppercase tracking-widest mb-3">
                        <AlertCircle size={14} /> Manual Action Required
                      </div>
                      <p className="text-xs text-white/60 mb-2">You must manually send <strong className="text-white">ETB {selectedRequest.amount.toLocaleString()}</strong> to the following account, then mark as Paid.</p>
                      <div className="bg-black/20 p-3 rounded-lg border border-white/10 font-mono text-[#E67700] font-bold text-center text-sm">
                        {selectedRequest.destination_account || 'UNKNOWN DESTINATION'}
                      </div>
                    </div>
                  )}
                </div>

                {/* Audit & Decisions */}
                <div className="p-8 bg-white/[0.01] flex flex-col justify-between">
                  <div>
                    {(selectedRequest.status === 'pending' || selectedRequest.status === 'requested') && (
                      <div className="space-y-4">
                        <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] block">Admin Notes (Required for Rejection)</label>
                        <textarea
                          value={adminNotes}
                          onChange={(e) => setAdminNotes(e.target.value)}
                          placeholder="Internal notes or rejection reason..."
                          className="w-full h-[120px] bg-white/5 border border-white/10 rounded-2xl p-4 text-sm text-white placeholder:text-white/20 focus:ring-1 focus:ring-[#B38728] outline-none transition-all resize-none font-mono"
                        />
                      </div>
                    )}

                    {selectedRequest.admin_notes && (selectedRequest.status === 'rejected' || selectedRequest.status === 'approved' || selectedRequest.status === 'paid') && (
                      <div className="mt-4 p-4 bg-white/5 rounded-xl border border-white/10">
                        <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] block mb-2">Past Admin Notes</label>
                        <p className="text-sm text-white/80 italic">"{selectedRequest.admin_notes}"</p>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  {selectedRequest.status === 'pending' && selectedRequest.type === 'topup' && (
                    <div className="mt-8 grid grid-cols-2 gap-3">
                      <button
                        onClick={() => handleProcess('rejected')}
                        disabled={isProcessing}
                        className="p-4 bg-error/10 text-error border border-error/20 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-error hover:text-white transition-all"
                      >
                        Reject Top-up
                      </button>
                      <button
                        onClick={() => handleProcess('approved')}
                        disabled={isProcessing}
                        className="p-4 bg-success text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:brightness-125 transition-all shadow-lg shadow-success/20"
                      >
                        Approve & Credit Wallet
                      </button>
                    </div>
                  )}

                  {selectedRequest.status === 'requested' && selectedRequest.type === 'withdrawal' && (
                    <div className="mt-8 grid grid-cols-2 gap-3">
                      <button
                        onClick={() => handleProcess('rejected')}
                        disabled={isProcessing}
                        className="p-4 bg-error/10 text-error border border-error/20 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-error hover:text-white transition-all"
                      >
                        Reject (Refund Wallet)
                      </button>
                      <button
                        onClick={() => handleProcess('paid')}
                        disabled={isProcessing}
                        className="p-4 bg-[#E67700] text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:brightness-125 transition-all shadow-lg shadow-[#E67700]/20"
                      >
                        Mark as Paid
                      </button>
                    </div>
                  )}

                  {(selectedRequest.status === 'approved' || selectedRequest.status === 'paid' || selectedRequest.status === 'rejected') && (
                    <div className="mt-8 p-6 rounded-2xl border flex items-center justify-center gap-4 bg-white/5 border-white/10">
                      <FileText className="text-white/40" />
                      <div>
                        <p className="text-xs font-black uppercase tracking-widest text-white/60">Ledger Closed</p>
                        <p className="text-[10px] text-white/40 font-mono mt-1">Status: {selectedRequest.status.toUpperCase()}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[600px] bg-white/[0.02] border border-dashed border-white/10 rounded-3xl flex flex-col items-center justify-center p-12 text-center">
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-6 border border-white/10 text-white/20">
                <DollarSign size={32} />
              </div>
              <h3 className="text-xl font-headline font-black text-white/60 uppercase">Select Transaction</h3>
              <p className="text-xs text-white/20 mt-2 max-w-[300px]">Review incoming top-ups or process outgoing withdrawal requests from the ledger.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function FilterButton({ active, onClick, label }: { active: boolean, onClick: () => void, label: string }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-lg text-[10px] font-black transition-all uppercase tracking-widest ${
        active ? 'bg-white text-black' : 'text-white/40 hover:text-white'
      }`}
    >
      {label}
    </button>
  );
}

function DataRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl border border-white/5">
      <span className="text-[10px] font-black text-white/20 uppercase tracking-widest">{label}</span>
      <span className={`text-xs font-bold ${highlight ? 'text-[#B38728] text-lg font-headline' : 'text-white'}`}>{value}</span>
    </div>
  );
}
