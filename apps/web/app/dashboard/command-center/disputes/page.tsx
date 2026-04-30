'use client';

import { useState, useEffect } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  AlertTriangle, 
  ShieldAlert, 
  CheckCircle2, 
  MessageSquare, 
  FileText, 
  User, 
  Store,
  Clock,
  ChevronRight,
  Gavel,
  Image as ImageIcon
} from 'lucide-react';

export default function DisputesPage() {
  const [disputes, setDisputes] = useState<any[]>([]);
  const [selectedDispute, setSelectedDispute] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');

  const supabase = createClientComponentClient();

  useEffect(() => {
    fetchDisputes();
  }, []);

  useEffect(() => {
    if (selectedDispute) {
      fetchMessages(selectedDispute.id);
    }
  }, [selectedDispute]);

  async function fetchDisputes() {
    const { data } = await supabase
      .from('disputes')
      .select(`
        *,
        orders (id, total, status, created_at, stores (name)),
        profiles:raised_by (display_name, phone)
      `)
      .order('created_at', { ascending: false });

    if (data) setDisputes(data);
    setLoading(false);
  }

  async function fetchMessages(disputeId: string) {
    const { data } = await supabase
      .from('dispute_messages')
      .select('*, profiles:sender_id(display_name, role)')
      .eq('dispute_id', disputeId)
      .order('created_at', { ascending: true });

    if (data) setMessages(data);
  }

  const handleResolve = async (status: string) => {
    if (!selectedDispute) return;

    const { error } = await supabase
      .from('disputes')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', selectedDispute.id);

    if (!error) {
      setSelectedDispute({ ...selectedDispute, status });
      fetchDisputes();
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedDispute) return;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from('dispute_messages')
      .insert({
        dispute_id: selectedDispute.id,
        sender_id: user.id,
        content: newMessage
      });

    if (!error) {
      setNewMessage('');
      fetchMessages(selectedDispute.id);
    }
  };

  return (
    <div className="flex h-[calc(100vh-100px)] overflow-hidden bg-background">
      {/* Sidebar: Dispute List */}
      <div className="w-[400px] border-r border-white/5 flex flex-col">
        <div className="p-6 border-b border-white/5">
          <div className="flex items-center gap-2 mb-2 text-accent">
            <AlertTriangle size={14} />
            <span className="text-[10px] font-black tracking-widest uppercase">Resolution Center</span>
          </div>
          <h2 className="text-xl font-headline font-black text-white uppercase tracking-tighter">Active Conflicts</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {disputes.map((dispute) => (
            <button
              key={dispute.id}
              onClick={() => setSelectedDispute(dispute)}
              className={`w-full text-left p-5 rounded-[24px] transition-all border ${
                selectedDispute?.id === dispute.id 
                ? 'bg-white/10 border-primary shadow-lg shadow-primary/5' 
                : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.05]'
              }`}
            >
              <div className="flex justify-between items-start mb-3">
                <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-full ${
                  dispute.status === 'open' ? 'bg-error/10 text-error' : 
                  dispute.status === 'resolved' ? 'bg-success/10 text-success' : 'bg-secondary/10 text-secondary'
                }`}>
                  {dispute.status}
                </span>
                <span className="text-[9px] font-bold text-foreground/30">{new Date(dispute.created_at).toLocaleDateString()}</span>
              </div>
              <h3 className="text-sm font-bold text-white mb-1">{dispute.reason}</h3>
              <p className="text-[10px] text-foreground/40 font-medium">Order: #{dispute.order_id.slice(0,8)} • {dispute.orders?.stores?.name}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Main View: Chat & Evidence */}
      {selectedDispute ? (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="p-8 border-b border-white/5 flex justify-between items-center bg-white/[0.01]">
            <div>
              <h1 className="text-2xl font-headline font-black text-white">Case #{selectedDispute.id.slice(0,8)}</h1>
              <div className="flex items-center gap-4 mt-1">
                 <div className="flex items-center gap-1 text-[10px] font-bold text-foreground/40">
                    <User size={12} /> {selectedDispute.profiles?.display_name}
                 </div>
                 <div className="flex items-center gap-1 text-[10px] font-bold text-foreground/40">
                    <Store size={12} /> {selectedDispute.orders?.stores?.name}
                 </div>
              </div>
            </div>
            <div className="flex gap-3">
               <button 
                onClick={() => handleResolve('resolved')}
                className="px-6 py-3 rounded-xl bg-success/10 text-success text-[10px] font-black uppercase tracking-widest hover:bg-success/20 transition-all border border-success/20"
               >
                 Mark Resolved
               </button>
               <button 
                onClick={() => handleResolve('closed')}
                className="px-6 py-3 rounded-xl bg-white/5 text-foreground/40 text-[10px] font-black uppercase tracking-widest hover:text-white transition-all border border-white/10"
               >
                 Close Case
               </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-10 space-y-8">
             {/* Dispute Context */}
             <div className="glass-panel p-8 rounded-[40px] border border-white/5 bg-white/[0.02]">
                <div className="flex items-start gap-4 mb-6">
                   <div className="p-4 rounded-2xl bg-secondary/10 text-secondary"><FileText size={24} /></div>
                   <div>
                      <h3 className="text-lg font-headline font-black text-white">Complainant Statement</h3>
                      <p className="text-sm text-foreground/60 leading-relaxed mt-2">{selectedDispute.description || "No detailed description provided."}</p>
                   </div>
                </div>
                {selectedDispute.evidence_urls?.length > 0 && (
                  <div className="grid grid-cols-4 gap-4 mt-8">
                     {selectedDispute.evidence_urls.map((url: string, i: number) => (
                       <div key={i} className="aspect-square rounded-2xl overflow-hidden border border-white/10 group relative cursor-zoom-in">
                          <img src={url} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                             <ImageIcon size={20} className="text-white" />
                          </div>
                       </div>
                     ))}
                  </div>
                )}
             </div>

             {/* Arbitration Chat */}
             <div className="space-y-6">
                <div className="flex items-center gap-3 mb-6">
                   <MessageSquare size={18} className="text-primary" />
                   <h3 className="text-sm font-black text-foreground/30 uppercase tracking-[0.3em]">Arbitration Thread</h3>
                </div>
                
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex ${msg.profiles?.role === 'admin' ? 'justify-center' : 'justify-start'}`}>
                    <div className={`max-w-md p-6 rounded-[32px] ${
                      msg.profiles?.role === 'admin' 
                      ? 'bg-primary/10 border border-primary/20' 
                      : 'bg-white/5 border border-white/10'
                    }`}>
                      <div className="flex items-center justify-between mb-2 gap-8">
                        <span className="text-[10px] font-black uppercase tracking-widest text-primary">{msg.profiles?.display_name}</span>
                        <span className="text-[8px] font-bold text-foreground/30 uppercase">{msg.profiles?.role}</span>
                      </div>
                      <p className="text-sm text-foreground/80 leading-relaxed">{msg.content}</p>
                    </div>
                  </div>
                ))}
             </div>
          </div>

          <div className="p-6 border-t border-white/5 bg-white/[0.01]">
            <div className="max-w-4xl mx-auto flex gap-4">
               <input 
                 type="text"
                 placeholder="Official arbitration message..."
                 className="flex-1 bg-white/5 border border-white/10 rounded-2xl px-6 text-white text-sm outline-none focus:border-primary"
                 value={newMessage}
                 onChange={e => setNewMessage(e.target.value)}
                 onKeyDown={e => e.key === 'Enter' && sendMessage()}
               />
               <button 
                onClick={sendMessage}
                className="px-8 py-4 rounded-2xl bg-white text-black font-headline font-black text-[10px] uppercase tracking-widest hover:bg-primary hover:text-white transition-all shadow-xl shadow-white/5"
               >
                 Send
               </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center opacity-20">
           <Gavel size={80} strokeWidth={1} className="mb-6" />
           <p className="font-headline font-black text-xl uppercase tracking-widest">Select a case for arbitration</p>
        </div>
      )}
    </div>
  );
}
