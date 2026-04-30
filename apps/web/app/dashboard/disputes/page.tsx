'use client'

import { useState, useEffect } from 'react'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import { Database } from '@adde/supabase'
import { 
  ShieldAlert, 
  Search,
  CheckCircle2, 
  XCircle, 
  Image as ImageIcon,
  Clock,
  ArrowRight,
  AlertTriangle,
  User,
  Store,
  FileText,
  Zap,
  RefreshCw
} from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  open:                { label: 'Open',         color: '#F59E0B', bg: 'rgba(245,158,11,0.1)' },
  resolved_refund:     { label: 'Refunded',     color: '#10B981', bg: 'rgba(16,185,129,0.1)' },
  resolved_pay_seller: { label: 'Paid Seller',  color: '#6366F1', bg: 'rgba(99,102,241,0.1)' },
}

const REASON_MAP: Record<string, string> = {
  wrong_item:   'Wrong Item Received',
  damaged:      'Damaged or Defective',
  never_arrived:'Never Arrived',
  counterfeit:  'Counterfeit / Fake',
  other:        'Other Issue',
}

export default function DisputesPage() {
  const supabase = createClientComponentClient<Database>()
  const [disputes, setDisputes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDispute, setSelectedDispute] = useState<any>(null)
  const [resolving, setResolving] = useState(false)
  const [adminNotes, setAdminNotes] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [filter, setFilter] = useState<'all' | 'open' | 'resolved'>('open')

  useEffect(() => { fetchDisputes() }, [])

  const fetchDisputes = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('disputes')
      .select(`
        *,
        order:order_id (
          id, total, subtotal, shipping_fee, status,
          buyer:buyer_id (display_name, email),
          stores (name)
        ),
        opened_by_profile:opened_by (display_name, email)
      `)
      .order('created_at', { ascending: false })

    if (error) toast.error('Failed to fetch disputes')
    else setDisputes(data || [])
    setLoading(false)
  }

  const handleResolve = async (resolution: 'refund_buyer' | 'pay_seller') => {
    if (!selectedDispute) return
    setResolving(true)
    const { error } = await supabase.rpc('resolve_dispute', {
      p_dispute_id: selectedDispute.id,
      p_resolution: resolution,
      p_admin_notes: adminNotes,
    })
    if (error) {
      toast.error(error.message)
    } else {
      toast.success(resolution === 'refund_buyer' ? '✅ Buyer refunded successfully' : '✅ Seller payment released')
      setSelectedDispute(null)
      setAdminNotes('')
      fetchDisputes()
    }
    setResolving(false)
  }

  const filtered = disputes.filter(d => {
    const matchFilter = filter === 'all' || (filter === 'open' ? d.status === 'open' : d.status !== 'open')
    const matchSearch = !searchQuery || 
      d.order?.id?.includes(searchQuery) ||
      d.opened_by_profile?.display_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.reason?.includes(searchQuery)
    return matchFilter && matchSearch
  })

  const openCount = disputes.filter(d => d.status === 'open').length

  return (
    <div className="p-8 space-y-8 h-full">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
              <ShieldAlert className="h-5 w-5 text-amber-400" />
            </div>
            <h1 className="text-3xl font-headline font-black tracking-tight">Dispute Center</h1>
            {openCount > 0 && (
              <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-black uppercase tracking-widest">
                {openCount} Active
              </span>
            )}
          </div>
          <p className="text-foreground/40 text-sm font-medium">Review evidence and resolve marketplace conflicts via escrow control.</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchDisputes}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/5 bg-white/5 hover:bg-white/10 transition-colors text-sm text-foreground/60 hover:text-white"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/30 h-4 w-4" />
            <input
              type="text"
              placeholder="Search disputes..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2.5 bg-white/5 border border-white/5 rounded-xl focus:outline-none focus:border-primary/50 text-sm w-56 placeholder:text-foreground/20 text-foreground transition-all"
            />
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        {(['open', 'all', 'resolved'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
              filter === f
                ? 'bg-primary text-white shadow-lg shadow-primary/20'
                : 'text-foreground/40 hover:text-white hover:bg-white/5'
            }`}
          >
            {f === 'all' ? 'All Cases' : f === 'open' ? '🔴 Open' : '✅ Resolved'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-12 gap-6 min-h-0">
        {/* Disputes List */}
        <div className="col-span-12 lg:col-span-7 space-y-3 overflow-y-auto">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-32 bg-white/3 rounded-3xl border border-white/5 animate-pulse" />
            ))
          ) : filtered.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center bg-white/3 rounded-3xl border border-white/5 border-dashed text-foreground/20">
              <ShieldAlert className="h-12 w-12 mb-4" />
              <p className="text-sm font-bold">No disputes found</p>
            </div>
          ) : (
            filtered.map((dispute) => {
              const status = STATUS_CONFIG[dispute.status] || STATUS_CONFIG.open
              const isSelected = selectedDispute?.id === dispute.id
              return (
                <button
                  key={dispute.id}
                  onClick={() => { setSelectedDispute(dispute); setAdminNotes('') }}
                  className={`w-full text-left p-5 rounded-3xl border transition-all duration-200 ${
                    isSelected
                      ? 'bg-primary/5 border-primary/30 shadow-lg shadow-primary/5'
                      : 'bg-white/3 border-white/5 hover:bg-white/5 hover:border-white/10'
                  }`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: status.bg }}>
                        <AlertTriangle className="h-4 w-4" style={{ color: status.color }} />
                      </div>
                      <div>
                        <h3 className="font-bold text-sm text-foreground">{REASON_MAP[dispute.reason] || dispute.reason}</h3>
                        <p className="text-[10px] text-foreground/40 mt-0.5 font-mono">#{dispute.order?.id?.slice(0, 8).toUpperCase()}</p>
                      </div>
                    </div>
                    <span
                      className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest"
                      style={{ color: status.color, backgroundColor: status.bg }}
                    >
                      {status.label}
                    </span>
                  </div>

                  {dispute.description && (
                    <p className="text-xs text-foreground/40 line-clamp-2 mb-3 leading-relaxed pl-12">
                      {dispute.description}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-3 border-t border-white/5 pl-12">
                    <div className="flex items-center gap-4 text-[10px] text-foreground/30 font-bold">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {format(new Date(dispute.created_at), 'MMM d, HH:mm')}
                      </span>
                      <span className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        {dispute.opened_by_profile?.display_name}
                      </span>
                    </div>
                    <div className="text-sm font-black text-foreground">
                      ETB {dispute.order?.total?.toLocaleString()}
                    </div>
                  </div>
                </button>
              )
            })
          )}
        </div>

        {/* Detail Panel */}
        <div className="col-span-12 lg:col-span-5">
          {selectedDispute ? (
            <div className="bg-white/3 rounded-3xl border border-white/5 p-6 sticky top-6 space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-base font-black tracking-tight uppercase text-foreground">Case Details</h2>
                <button
                  onClick={() => setSelectedDispute(null)}
                  className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-foreground/40 hover:text-white transition-colors"
                >
                  <XCircle className="h-4 w-4" />
                </button>
              </div>

              {/* Financial Breakdown */}
              <div className="bg-white/5 rounded-2xl p-4 space-y-2">
                <p className="text-[10px] font-black tracking-widest text-foreground/30 uppercase mb-3">Escrow Breakdown</p>
                <div className="flex justify-between text-sm">
                  <span className="text-foreground/50">Item Subtotal</span>
                  <span className="font-bold text-foreground">ETB {selectedDispute.order?.subtotal?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-foreground/50">Shipping Fee</span>
                  <span className="font-bold text-foreground">ETB {selectedDispute.order?.shipping_fee?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm pt-2 border-t border-white/5">
                  <span className="font-black text-foreground/70">Total Locked</span>
                  <span className="font-black text-amber-400">ETB {selectedDispute.order?.total?.toLocaleString()}</span>
                </div>
              </div>

              {/* Parties */}
              <div>
                <p className="text-[10px] font-black tracking-widest text-foreground/30 uppercase mb-3">Involved Parties</p>
                <div className="flex items-center justify-between bg-white/5 rounded-2xl p-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-blue-500/10 flex items-center justify-center">
                      <User className="h-4 w-4 text-blue-400" />
                    </div>
                    <div>
                      <p className="text-[10px] text-foreground/40 font-black uppercase">Buyer</p>
                      <p className="text-sm font-bold text-foreground">{selectedDispute.order?.buyer?.display_name}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-foreground/20" />
                  <div className="flex items-center gap-2 text-right">
                    <div>
                      <p className="text-[10px] text-foreground/40 font-black uppercase">Seller</p>
                      <p className="text-sm font-bold text-foreground">{selectedDispute.order?.stores?.name}</p>
                    </div>
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                      <Store className="h-4 w-4 text-emerald-400" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Evidence */}
              <div>
                <p className="text-[10px] font-black tracking-widest text-foreground/30 uppercase mb-3">Evidence Submitted</p>
                {selectedDispute.evidence_urls?.length > 0 ? (
                  <div className="grid grid-cols-3 gap-2">
                    {selectedDispute.evidence_urls.map((url: string, i: number) => (
                      <a key={i} href={url} target="_blank" rel="noreferrer"
                        className="aspect-square rounded-xl overflow-hidden bg-white/5 border border-white/5 hover:opacity-80 transition-opacity">
                        <img src={url} alt="Evidence" className="w-full h-full object-cover" />
                      </a>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 bg-white/3 rounded-2xl flex flex-col items-center text-foreground/20 border border-white/5 border-dashed">
                    <ImageIcon className="h-8 w-8 mb-2" />
                    <p className="text-xs font-bold">No photos submitted</p>
                  </div>
                )}
              </div>

              {/* Description */}
              {selectedDispute.description && (
                <div>
                  <p className="text-[10px] font-black tracking-widest text-foreground/30 uppercase mb-3">Claimant Statement</p>
                  <div className="bg-white/5 rounded-2xl p-4 border-l-2 border-amber-500/40">
                    <div className="flex items-start gap-2">
                      <FileText className="h-4 w-4 text-foreground/30 mt-0.5 flex-shrink-0" />
                      <p className="text-sm text-foreground/60 leading-relaxed italic">
                        "{selectedDispute.description}"
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Resolution */}
              {selectedDispute.status === 'open' ? (
                <div className="space-y-4 pt-2 border-t border-white/5">
                  <div>
                    <label className="text-[10px] font-black tracking-widest text-foreground/30 uppercase block mb-2">
                      Investigation Notes
                    </label>
                    <textarea
                      value={adminNotes}
                      onChange={e => setAdminNotes(e.target.value)}
                      placeholder="Document your findings before resolving..."
                      className="w-full p-4 bg-white/5 border border-white/5 rounded-2xl text-sm focus:outline-none focus:border-primary/30 min-h-[90px] resize-none text-foreground placeholder:text-foreground/20 font-medium"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => handleResolve('refund_buyer')}
                      disabled={resolving}
                      className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-all disabled:opacity-50 group"
                    >
                      <XCircle className="h-6 w-6 text-rose-400 group-hover:scale-110 transition-transform" />
                      <div className="text-center">
                        <p className="text-[10px] font-black uppercase tracking-wider text-rose-400">Refund Buyer</p>
                        <p className="text-[9px] text-foreground/30 mt-0.5">Escrow → Buyer wallet</p>
                      </div>
                    </button>
                    <button
                      onClick={() => handleResolve('pay_seller')}
                      disabled={resolving}
                      className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 transition-all disabled:opacity-50 group"
                    >
                      <CheckCircle2 className="h-6 w-6 text-emerald-400 group-hover:scale-110 transition-transform" />
                      <div className="text-center">
                        <p className="text-[10px] font-black uppercase tracking-wider text-emerald-400">Pay Seller</p>
                        <p className="text-[9px] text-foreground/30 mt-0.5">Escrow → Seller wallet</p>
                      </div>
                    </button>
                  </div>

                  {resolving && (
                    <div className="flex items-center justify-center gap-3 py-3 text-foreground/40 text-sm">
                      <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                      Processing resolution...
                    </div>
                  )}
                </div>
              ) : (
                <div className="pt-4 border-t border-white/5">
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                    <p className="text-[10px] font-black text-foreground/30 uppercase tracking-widest mb-2">Final Resolution</p>
                    <div className="flex items-center gap-2">
                      <Zap className="h-4 w-4 text-primary" />
                      <p className="text-sm font-black text-foreground capitalize">
                        {STATUS_CONFIG[selectedDispute.status]?.label}
                      </p>
                    </div>
                    {selectedDispute.admin_notes && (
                      <p className="text-xs text-foreground/40 italic mt-3 leading-relaxed border-t border-white/5 pt-3">
                        "{selectedDispute.admin_notes}"
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center p-12 text-center text-foreground/20 bg-white/3 rounded-3xl border border-white/5 border-dashed">
              <ShieldAlert className="h-14 w-14 mb-4" />
              <p className="text-sm font-bold mb-1">Select a dispute</p>
              <p className="text-xs">Review evidence, parties, and issue a binding resolution</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
