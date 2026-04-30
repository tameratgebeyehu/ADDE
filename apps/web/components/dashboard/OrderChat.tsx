'use client';

import { useState, useEffect, useRef } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Send, Clock, Phone, User, ShieldCheck, Zap } from 'lucide-react';
import { format } from 'date-fns';

interface OrderChatProps {
  orderId: string;
  currentUserId: string;
}

export default function OrderChat({ orderId, currentUserId }: OrderChatProps) {
  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [participants, setParticipants] = useState<Record<string, any>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const supabase = createClientComponentClient();

  useEffect(() => {
    fetchMessages();
    fetchParticipants();
    
    const channel = supabase
      .channel(`order_chat_${orderId}`)
      .on('postgres_changes', { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'messages', 
        filter: `order_id=eq.${orderId}` 
      }, async (payload) => {
        if (payload.new.sender_id === currentUserId) return;
        
        // Ensure participant exists
        if (!participants[payload.new.sender_id]) {
           const { data: p } = await supabase.from('profiles').select('display_name, role').eq('id', payload.new.sender_id).single();
           if (p) setParticipants(prev => ({ ...prev, [payload.new.sender_id]: p }));
        }
        
        setMessages(prev => [...prev, payload.new]);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [orderId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchParticipants = async () => {
    const { data: order } = await supabase
      .from('orders')
      .select('buyer_id, assigned_courier_id, store:store_id(owner_id)')
      .eq('id', orderId)
      .single();
    
    if (order) {
      const ids = [order.buyer_id, order.assigned_courier_id, order.store?.owner_id].filter(Boolean);
      const { data: profiles } = await supabase.from('profiles').select('id, display_name, role').in('id', ids);
      const pMap = (profiles || []).reduce((acc, p) => ({ ...acc, [p.id]: p }), {});
      setParticipants(pMap);
    }
  };

  const fetchMessages = async () => {
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at', { ascending: true });
    
    if (data) setMessages(data);
    setLoading(false);
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim()) return;

    const content = inputText.trim();
    setInputText('');

    // Optimistic Update
    const tempId = `temp-${Date.now()}`;
    const newMessage = {
      id: tempId,
      order_id: orderId,
      sender_id: currentUserId,
      content,
      created_at: new Date().toISOString(),
      sending: true
    };

    setMessages(prev => [...prev, newMessage]);

    const { data, error } = await supabase
      .from('messages')
      .insert({
        order_id: orderId,
        sender_id: currentUserId,
        content
      })
      .select()
      .single();

    if (error) {
      setMessages(prev => prev.filter(m => m.id !== tempId));
      setInputText(content);
    } else {
      setMessages(prev => prev.map(m => m.id === tempId ? data : m));
    }
  };

  return (
    <div className="flex flex-col h-[600px] glass-panel rounded-[32px] overflow-hidden border border-white/5 bg-surface-container/20">
      {/* Chat Header */}
      <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center text-accent border border-accent/20">
            <Zap size={18} />
          </div>
          <div>
            <h3 className="font-headline font-black text-white text-sm uppercase tracking-tight">Delivery Coordination</h3>
            <p className="text-[10px] text-foreground/40 font-bold uppercase tracking-widest">Real-time Order Support</p>
          </div>
        </div>
        <div className="flex gap-2">
           <button className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-foreground/40 hover:text-white transition-all">
             <Phone size={16} />
           </button>
        </div>
      </div>

      {/* Message List */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
        {loading ? (
          <div className="h-full flex items-center justify-center">
             <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.sender_id === currentUserId;
            const sender = participants[msg.sender_id];
            const roleLabel = sender?.role?.toUpperCase() || 'USER';

            return (
              <div 
                key={msg.id} 
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}
              >
                {!isMe && (
                  <span className="text-[9px] font-black text-foreground/30 uppercase tracking-widest mb-1 ml-3">
                    {sender?.display_name || 'Loading...'} • {roleLabel}
                  </span>
                )}
                <div 
                  className={`max-w-[80%] p-4 rounded-3xl text-sm leading-relaxed shadow-lg ${
                    isMe 
                      ? 'bg-white text-black rounded-br-lg' 
                      : 'bg-white/5 text-white border border-white/5 rounded-bl-lg'
                  } ${msg.sending ? 'opacity-50' : ''}`}
                >
                  {msg.content}
                  <div className={`mt-2 flex items-center justify-end gap-1.5 opacity-30 text-[9px] font-bold ${isMe ? 'text-black' : 'text-white'}`}>
                    {format(new Date(msg.created_at), 'HH:mm')}
                    {isMe && msg.sending && <Clock size={8} />}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Chat Input */}
      <form onSubmit={handleSendMessage} className="p-4 bg-white/[0.01] border-t border-white/5">
        <div className="relative flex items-center gap-3">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type your message..."
            className="flex-1 bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm text-white placeholder:text-foreground/20 focus:outline-none focus:border-accent/50 transition-all"
          />
          <button 
            type="submit"
            disabled={!inputText.trim()}
            className="p-4 bg-white text-black rounded-2xl hover:bg-accent hover:text-white transition-all shadow-xl shadow-white/5 disabled:opacity-20"
          >
            <Send size={18} />
          </button>
        </div>
      </form>
    </div>
  );
}
