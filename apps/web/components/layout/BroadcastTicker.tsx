'use client';

import { useState, useEffect } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Zap, TrendingUp, Info, ChevronRight } from 'lucide-react';
import Link from 'next/link';

export default function BroadcastTicker() {
  const [messages, setMessages] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const supabase = createClientComponentClient();

  useEffect(() => {
    async function fetchBroadcasts() {
      const { data } = await supabase
        .from('broadcast_messages')
        .select('*')
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(5);
      
      if (data) setMessages(data);
    }

    fetchBroadcasts();

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (messages.length > 0 ? (prev + 1) % messages.length : 0));
    }, 5000);

    return () => clearInterval(interval);
  }, [messages.length]);

  if (messages.length === 0) return null;

  const current = messages[currentIndex];

  return (
    <div className="h-10 bg-black border-b border-white/10 relative overflow-hidden flex items-center">
      {/* Moving Background Glow */}
      <div className="absolute inset-0 bg-gradient-to-r from-accent/5 via-secondary/5 to-accent/5 animate-pulse" />
      
      <div className="max-w-7xl mx-auto w-full px-6 flex items-center justify-center gap-6 relative z-10">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-accent/20 text-accent text-[9px] font-black uppercase tracking-widest border border-accent/20">
             <div className="w-1 h-1 rounded-full bg-accent animate-ping" />
             Live
          </div>
        </div>

        <div className="flex-1 overflow-hidden h-full flex items-center justify-center">
          <div 
            key={currentIndex}
            className="flex items-center gap-3 animate-in slide-in-from-bottom-2 fade-in duration-500"
          >
             <span className="text-[11px] font-bold text-white/80 tracking-tight text-center">
                {current.content}
             </span>
             {current.store_id && (
               <Link 
                 href={`/store/${current.store_id}`}
                 className="flex items-center gap-1 text-[10px] font-black text-accent uppercase tracking-widest hover:underline"
               >
                 Shop Now
                 <ChevronRight size={10} />
               </Link>
             )}
          </div>
        </div>

        <div className="hidden md:flex items-center gap-4 text-[9px] font-black uppercase tracking-[0.2em] text-white/20">
           <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
           <span className="w-1 h-1 rounded-full bg-white/10" />
           <span>ADDE Network</span>
        </div>
      </div>
    </div>
  );
}
