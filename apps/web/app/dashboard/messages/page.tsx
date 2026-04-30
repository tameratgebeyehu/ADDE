'use client';

import { useState } from 'react';
import { 
  Search, 
  Send, 
  MoreHorizontal, 
  Phone, 
  Video, 
  Info,
  CheckCheck
} from 'lucide-react';

export default function MessagesPage() {
  const [selectedChat, setSelectedChat] = useState(0);

  const chats = [
    { id: 0, name: 'Abebe B.', lastMsg: 'Is the item still available?', time: '12:45 PM', unread: 2, avatar: 'A' },
    { id: 1, name: 'Traditional Goods Store', lastMsg: 'Your order has been confirmed.', time: 'Yesterday', unread: 0, avatar: 'T' },
    { id: 2, name: 'Mekonnen K.', lastMsg: 'Can you lower the price to 400?', time: 'Yesterday', unread: 0, avatar: 'M' },
    { id: 3, name: 'ADDE Support', lastMsg: 'How can we help you today?', time: 'Monday', unread: 0, avatar: 'S' },
  ];

  return (
    <div className="h-[calc(100vh-64px)] flex overflow-hidden">
      {/* Chat List */}
      <div className="w-80 border-r border-white/10 flex flex-col bg-surface-container/20">
        <div className="p-6 border-b border-white/10">
          <h1 className="text-xl font-headline font-bold mb-4">Messages</h1>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/40" size={16} />
            <input 
              type="text" 
              placeholder="Search conversations..." 
              className="w-full bg-surface-container border border-white/5 rounded-xl py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-secondary transition-colors"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {chats.map((chat) => (
            <button 
              key={chat.id}
              onClick={() => setSelectedChat(chat.id)}
              className={`w-full p-4 flex items-center gap-4 hover:bg-white/5 transition-colors border-b border-white/5 text-left
                ${selectedChat === chat.id ? 'bg-secondary/10 border-r-2 border-r-secondary' : ''}
              `}
            >
              <div className="w-12 h-12 rounded-full bg-surface-high flex items-center justify-center border border-white/10 font-bold shrink-0">
                {chat.avatar}
              </div>
              <div className="flex-1 overflow-hidden">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold text-sm truncate">{chat.name}</span>
                  <span className="text-[10px] text-foreground/40 uppercase font-bold">{chat.time}</span>
                </div>
                <p className={`text-xs truncate ${chat.unread > 0 ? 'text-white font-medium' : 'text-foreground/40'}`}>
                  {chat.lastMsg}
                </p>
              </div>
              {chat.unread > 0 && (
                <div className="w-5 h-5 bg-secondary rounded-full flex items-center justify-center text-[10px] font-bold">
                  {chat.unread}
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Window */}
      <div className="flex-1 flex flex-col bg-background relative">
        {/* Chat Header */}
        <div className="h-16 border-b border-white/10 px-6 flex items-center justify-between bg-surface-container/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-surface-high flex items-center justify-center border border-white/10 font-bold">
              {chats[selectedChat].avatar}
            </div>
            <div>
              <p className="font-bold text-sm">{chats[selectedChat].name}</p>
              <p className="text-[10px] text-success font-bold uppercase tracking-widest">Online</p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-foreground/40">
            <button className="hover:text-white transition-colors"><Phone size={18} /></button>
            <button className="hover:text-white transition-colors"><Video size={18} /></button>
            <button className="hover:text-white transition-colors"><Info size={18} /></button>
            <div className="w-[1px] h-4 bg-white/10 mx-2"></div>
            <button className="hover:text-white transition-colors"><MoreHorizontal size={18} /></button>
          </div>
        </div>

        {/* Message Area */}
        <div className="flex-1 overflow-y-auto p-8 space-y-6">
          <div className="flex justify-center">
            <span className="px-3 py-1 bg-white/5 rounded-full text-[10px] font-bold text-foreground/40 uppercase tracking-widest">Today</span>
          </div>
          
          <Msg type="received" text="Hello! Is the item still available for purchase?" time="12:40 PM" />
          <Msg type="sent" text="Yes, it is! I just verified the stock this morning." time="12:42 PM" read />
          <Msg type="received" text="Great. Can you ship to Bole area?" time="12:45 PM" />
          <Msg type="sent" text="Absolutely. Delivery to Bole is ETB 150. You can proceed with the checkout in the app and I'll see the order here." time="12:46 PM" read />
        </div>

        {/* Input Area */}
        <div className="p-6 border-t border-white/10 bg-surface-container/5">
          <div className="relative">
            <input 
              type="text" 
              placeholder="Type your message..." 
              className="w-full bg-surface-container border border-white/10 rounded-2xl py-4 pl-6 pr-16 focus:outline-none focus:border-secondary transition-colors"
            />
            <button className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-secondary text-white rounded-xl flex items-center justify-center hover:opacity-90 transition-opacity">
              <Send size={18} />
            </button>
          </div>
          <p className="mt-3 text-[10px] text-foreground/20 text-center uppercase font-bold tracking-widest">
            End-to-end encrypted • Secure Marketplace
          </p>
        </div>
      </div>
    </div>
  );
}

function Msg({ type, text, time, read = false }: { type: 'sent' | 'received'; text: string; time: string; read?: boolean }) {
  return (
    <div className={`flex ${type === 'sent' ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[70%] p-4 rounded-2xl ${
        type === 'sent' ? 'bg-secondary text-white rounded-tr-none' : 'bg-surface-container/50 border border-white/5 rounded-tl-none'
      }`}>
        <p className="text-sm leading-relaxed">{text}</p>
        <div className={`flex items-center gap-1 mt-2 ${type === 'sent' ? 'justify-end' : 'justify-start'}`}>
          <span className={`text-[10px] uppercase font-bold ${type === 'sent' ? 'text-white/40' : 'text-foreground/20'}`}>
            {time}
          </span>
          {type === 'sent' && (
            <CheckCheck size={12} className={read ? 'text-accent' : 'text-white/20'} />
          )}
        </div>
      </div>
    </div>
  );
}
