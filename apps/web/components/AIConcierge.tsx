'use client'

import { useState, useRef, useEffect } from 'react'
import { Bot, X, Send, Sparkles, Loader2, DollarSign, Tag, ExternalLink } from 'lucide-react'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import { Database } from '@adde/supabase'
import Image from 'next/image'
import Link from 'next/link'

interface Message {
  id: string
  role: 'user' | 'ai'
  text: string
  products?: any[]
  timestamp: Date
}

export default function AIConcierge() {
  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'ai',
      text: "Hi! I'm your ADDE AI Concierge. Tell me what you're looking for, your budget, or your style, and I'll find the perfect items.",
      timestamp: new Date()
    }
  ])
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const supabase = createClientComponentClient<Database>()

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isOpen])

  const handleSend = async () => {
    if (!input.trim()) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/ai-concierge`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
        },
        body: JSON.stringify({ query: userMessage.text })
      })

      const data = await res.json()
      
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        text: data.message || "Here's what I found:",
        products: data.products,
        timestamp: new Date()
      }

      setMessages(prev => [...prev, aiMessage])
    } catch (error) {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        text: "I'm having trouble connecting to the neural network right now. Please try again.",
        timestamp: new Date()
      }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-14 h-14 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 ${
          isOpen ? 'bg-surface border border-accent/20 rotate-90 scale-90 opacity-0 pointer-events-none' : 'bg-accent hover:scale-105 hover:shadow-accent/30'
        }`}
      >
        <Sparkles size={24} className="text-white" />
      </button>

      {/* Chat Window */}
      <div
        className={`absolute bottom-0 right-0 w-[380px] h-[600px] bg-surface border border-accent/20 rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all duration-300 origin-bottom-right ${
          isOpen ? 'scale-100 opacity-100' : 'scale-50 opacity-0 pointer-events-none'
        }`}
      >
        {/* Header */}
        <div className="p-4 border-b border-accent/10 bg-surface flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center relative">
              <Bot size={20} className="text-accent" />
              <div className="absolute top-0 right-0 w-2.5 h-2.5 bg-success rounded-full border-2 border-surface"></div>
            </div>
            <div>
              <h3 className="font-bold text-foreground leading-tight">ADDE AI</h3>
              <p className="text-xs text-foreground/50">Smart Shopping Assistant</p>
            </div>
          </div>
          <button onClick={() => setIsOpen(false)} className="text-foreground/40 hover:text-foreground">
            <X size={20} />
          </button>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-background/50">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[85%] p-3 rounded-2xl ${
                  msg.role === 'user'
                    ? 'bg-accent text-white rounded-br-sm'
                    : 'bg-surface border border-accent/10 text-foreground rounded-bl-sm shadow-sm'
                }`}
              >
                <p className="text-sm leading-relaxed">{msg.text}</p>
              </div>
              
              {/* Product Carousel inside chat */}
              {msg.products && msg.products.length > 0 && (
                <div className="w-full mt-3 flex overflow-x-auto pb-4 snap-x gap-3 hide-scrollbar">
                  {msg.products.map(p => (
                    <div key={p.id} className="min-w-[160px] max-w-[160px] snap-center bg-surface border border-accent/10 rounded-xl overflow-hidden shadow-sm flex-shrink-0">
                      <div className="w-full h-32 relative bg-background">
                        {p.images?.[0] ? (
                          <Image src={p.images[0]} alt={p.title} fill className="object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Tag size={24} className="text-foreground/20" />
                          </div>
                        )}
                      </div>
                      <div className="p-3">
                        <h4 className="font-bold text-sm text-foreground line-clamp-1">{p.title}</h4>
                        <p className="text-accent font-black text-xs mt-1">{p.price} ETB</p>
                        <Link 
                          href={`/product/${p.id}`}
                          className="mt-2 w-full py-1.5 bg-background hover:bg-accent/5 border border-accent/20 rounded-lg text-xs font-bold text-accent flex items-center justify-center gap-1 transition-colors"
                        >
                          View Item <ExternalLink size={10} />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex items-start">
              <div className="bg-surface border border-accent/10 p-3 rounded-2xl rounded-bl-sm flex items-center gap-2">
                <Loader2 size={16} className="text-accent animate-spin" />
                <span className="text-xs text-foreground/50">Analyzing catalog...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-surface border-t border-accent/10">
          <div className="relative flex items-center">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="E.g. Gaming laptop under 80k..."
              className="w-full bg-background border border-accent/20 rounded-full py-3 pl-4 pr-12 text-sm text-foreground focus:outline-none focus:border-accent"
              disabled={loading}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || loading}
              className="absolute right-2 w-8 h-8 flex items-center justify-center rounded-full bg-accent text-white disabled:opacity-50 disabled:bg-foreground/20 transition-colors"
            >
              <Send size={14} />
            </button>
          </div>
          <div className="flex items-center gap-2 mt-3 overflow-x-auto hide-scrollbar pb-1">
            <span className="text-[10px] font-bold text-foreground/40 uppercase tracking-wider whitespace-nowrap">Try:</span>
            {['"Comfortable running shoes"', '"Phone under 20000"'].map(hint => (
              <button
                key={hint}
                onClick={() => setInput(hint.replace(/"/g, ''))}
                className="text-[11px] bg-accent/5 text-accent px-2.5 py-1 rounded-full whitespace-nowrap hover:bg-accent/10"
              >
                {hint}
              </button>
            ))}
          </div>
        </div>
      </div>

      <style jsx global>{`
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  )
}
