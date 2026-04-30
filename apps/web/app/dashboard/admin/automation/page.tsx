'use client'

import { useEffect, useState, useCallback, ReactNode } from 'react'
import { createClient } from '@/lib/supabase/client'
import { 
  Banknote, Building, Zap, RefreshCw, Truck, Clock, Scale, 
  Bot, Settings, Activity, CheckCircle, XCircle, Flag, TrendingDown
} from 'lucide-react'

// ── Types ──────────────────────────────────────────────────────
interface AutomationJob {
  id: string
  name: string
  schedule: string
  scheduleLabel: string
  description: string
  icon: ReactNode
  color: string
  lastCount: number | null
  status: 'active' | 'idle' | 'running'
}

interface LogEntry {
  id: string
  action_type: string
  entity_type: string
  entity_id: string
  details: Record<string, unknown>
  created_at: string
}

interface Stats {
  total_actions_24h: number
  escrow_released: number
  withdrawals_processed: number
  orders_cancelled: number
  disputes_resolved: number
  subscriptions_renewed: number
}

// ── Constants ──────────────────────────────────────────────────
const JOBS: AutomationJob[] = [
  {
    id: 'release_escrow',
    name: 'Escrow Auto-Release',
    schedule: '0 * * * *',
    scheduleLabel: 'Every Hour',
    description: 'Releases held funds to sellers 3 days after delivery with no dispute.',
    icon: <Banknote size={20} />,
    color: '#10B981',
    lastCount: null,
    status: 'active',
  },
  {
    id: 'withdrawal_trigger',
    name: 'Withdrawal Auto-Processing',
    schedule: 'On Insert',
    scheduleLabel: 'Instant (DB Trigger)',
    description: 'Auto-approves withdrawals ≤ ETB 10,000. Queues larger amounts for review.',
    icon: <Building size={20} />,
    color: '#6366F1',
    lastCount: null,
    status: 'active',
  },
  {
    id: 'sync_flash_sales',
    name: 'Flash Sale Lifecycle',
    schedule: '* * * * *',
    scheduleLabel: 'Every Minute',
    description: 'Activates upcoming sales and ends expired or sold-out campaigns.',
    icon: <Zap size={20} />,
    color: '#F59E0B',
    lastCount: null,
    status: 'active',
  },
  {
    id: 'renew_subscriptions',
    name: 'Pro Subscription Renewal',
    schedule: '0 0 * * *',
    scheduleLabel: 'Daily Midnight',
    description: 'Auto-renews Pro plans from seller wallet. Gracefully downgrades if insufficient.',
    icon: <RefreshCw size={20} />,
    color: '#8B5CF6',
    lastCount: null,
    status: 'active',
  },
  {
    id: 'courier_trigger',
    name: 'Courier Auto-Assignment',
    schedule: 'On Confirm',
    scheduleLabel: 'Instant (DB Trigger)',
    description: 'Assigns best-rated available courier to confirmed orders automatically.',
    icon: <Truck size={20} />,
    color: '#00E5FF',
    lastCount: null,
    status: 'active',
  },
  {
    id: 'cancel_stale_orders',
    name: 'Stale Order Cancellation',
    schedule: '*/30 * * * *',
    scheduleLabel: 'Every 30 Minutes',
    description: 'Cancels unpaid orders after 1 hour, restoring product stock.',
    icon: <Clock size={20} />,
    color: '#EF4444',
    lastCount: null,
    status: 'active',
  },
  {
    id: 'resolve_disputes',
    name: 'Dispute Auto-Resolution',
    schedule: '0 3 * * *',
    scheduleLabel: 'Daily 6 AM EAT',
    description: 'Warns seller at Day 5. Auto-resolves in buyer\'s favor at Day 7 of silence.',
    icon: <Scale size={20} />,
    color: '#F97316',
    lastCount: null,
    status: 'active',
  },
]

const ACTION_LABELS: Record<string, string> = {
  escrow_release: 'Escrow Released',
  withdrawal_auto_approved: 'Withdrawal Auto-Approved',
  withdrawal_rejected: 'Withdrawal Rejected',
  flash_sale_started: 'Flash Sale Activated',
  flash_sale_ended: 'Flash Sale Ended',
  subscription_renewed: 'Subscription Renewed',
  subscription_expired_no_balance: 'Subscription Expired',
  courier_auto_assigned: 'Courier Assigned',
  order_auto_cancelled: 'Order Cancelled',
  dispute_auto_resolved: 'Dispute Auto-Resolved',
}

const ACTION_ICONS: Record<string, ReactNode> = {
  escrow_release: <Banknote size={16} />,
  withdrawal_auto_approved: <Building size={16} />,
  withdrawal_rejected: <XCircle size={16} />,
  flash_sale_started: <Zap size={16} />,
  flash_sale_ended: <Flag size={16} />,
  subscription_renewed: <RefreshCw size={16} />,
  subscription_expired_no_balance: <TrendingDown size={16} />,
  courier_auto_assigned: <Truck size={16} />,
  order_auto_cancelled: <Clock size={16} />,
  dispute_auto_resolved: <Scale size={16} />,
}

// ── Component ──────────────────────────────────────────────────
export default function AutomationDashboard() {
  const supabase = createClient()
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [stats, setStats] = useState<Stats>({
    total_actions_24h: 0,
    escrow_released: 0,
    withdrawals_processed: 0,
    orders_cancelled: 0,
    disputes_resolved: 0,
    subscriptions_renewed: 0,
  })
  const [loading, setLoading] = useState(true)
  const [runningJob, setRunningJob] = useState<string | null>(null)
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date())

  const fetchData = useCallback(async () => {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()

    const { data: logData } = await supabase
      .from('automation_log')
      .select('*')
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(100)

    if (logData) {
      setLogs(logData)
      setStats({
        total_actions_24h: logData.length,
        escrow_released: logData.filter(l => l.action_type === 'escrow_release').length,
        withdrawals_processed: logData.filter(l => l.action_type === 'withdrawal_auto_approved').length,
        orders_cancelled: logData.filter(l => l.action_type === 'order_auto_cancelled').length,
        disputes_resolved: logData.filter(l => l.action_type === 'dispute_auto_resolved').length,
        subscriptions_renewed: logData.filter(l => l.action_type === 'subscription_renewed').length,
      })
    }
    setLastRefresh(new Date())
    setLoading(false)
  }, [supabase])

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 30_000)
    return () => clearInterval(interval)
  }, [fetchData])

  // Manual trigger for a specific routine
  const triggerRoutine = async (jobId: string) => {
    if (runningJob) return
    setRunningJob(jobId)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/automation-cron`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.access_token}`,
          },
          body: JSON.stringify({ routine: jobId }),
        }
      )
      await fetchData()
    } finally {
      setRunningJob(null)
    }
  }

  const formatTime = (iso: string) => {
    const d = new Date(iso)
    return d.toLocaleString('en-ET', {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    })
  }

  const timeSince = (iso: string) => {
    const diff = Date.now() - new Date(iso).getTime()
    const m = Math.floor(diff / 60000)
    if (m < 1) return 'just now'
    if (m < 60) return `${m}m ago`
    const h = Math.floor(m / 60)
    if (h < 24) return `${h}h ago`
    return `${Math.floor(h / 24)}d ago`
  }

  return (
    <div style={{ padding: '32px', maxWidth: '1400px', margin: '0 auto', fontFamily: 'Inter, sans-serif' }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
            <div style={{
              width: '10px', height: '10px', borderRadius: '50%',
              background: '#10B981', boxShadow: '0 0 8px #10B981',
              animation: 'pulse 2s infinite',
            }} />
            <h1 style={{ fontSize: '28px', fontWeight: 700, color: '#fff', margin: 0 }}>
              Automation Engine
            </h1>
          </div>
          <p style={{ color: '#94A3B8', margin: 0, fontSize: '14px' }}>
            7 systems running autonomously · Zero human intervention required
          </p>
        </div>
        <button
          onClick={fetchData}
          style={{
            background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
            color: '#94A3B8', padding: '8px 16px', borderRadius: '8px',
            cursor: 'pointer', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px',
          }}
        >
          ↻ Refresh · {lastRefresh.toLocaleTimeString('en-ET', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </button>
      </div>

      {/* Stats Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '16px', marginBottom: '32px' }}>
        {[
          { label: 'Actions (24h)', value: stats.total_actions_24h, icon: <Activity size={22} />, color: '#00E5FF' },
          { label: 'Escrow Released', value: stats.escrow_released, icon: <Banknote size={22} />, color: '#10B981' },
          { label: 'Withdrawals', value: stats.withdrawals_processed, icon: <Building size={22} />, color: '#6366F1' },
          { label: 'Orders Cancelled', value: stats.orders_cancelled, icon: <Clock size={22} />, color: '#EF4444' },
          { label: 'Disputes Closed', value: stats.disputes_resolved, icon: <Scale size={22} />, color: '#F97316' },
          { label: 'Subs Renewed', value: stats.subscriptions_renewed, icon: <RefreshCw size={22} />, color: '#8B5CF6' },
        ].map(s => (
          <div key={s.label} style={{
            background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px', padding: '20px 16px', textAlign: 'center',
          }}>
            <div style={{ marginBottom: '8px', display: 'flex', justifyContent: 'center', color: s.color }}>{s.icon}</div>
            <div style={{ fontSize: '28px', fontWeight: 700, color: s.color, lineHeight: 1 }}>
              {loading ? '—' : s.value}
            </div>
            <div style={{ fontSize: '11px', color: '#64748B', marginTop: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {s.label}
            </div>
          </div>
        ))}
      </div>

      {/* Job Cards Grid */}
      <h2 style={{ color: '#CBD5E1', fontSize: '16px', fontWeight: 600, marginBottom: '16px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
        Active Systems
      </h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px', marginBottom: '40px' }}>
        {JOBS.map(job => (
          <div key={job.id} style={{
            background: 'rgba(255,255,255,0.04)',
            border: `1px solid ${job.color}22`,
            borderRadius: '16px', padding: '20px',
            transition: 'border-color 0.2s',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '40px', height: '40px', borderRadius: '10px',
                  background: `${job.color}18`, display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: '20px',
                }}>
                  {job.icon}
                </div>
                <div>
                  <div style={{ fontWeight: 600, color: '#F1F5F9', fontSize: '14px' }}>{job.name}</div>
                  <div style={{ fontSize: '11px', color: job.color, marginTop: '2px' }}>
                    {job.scheduleLabel}
                  </div>
                </div>
              </div>
              {/* Active badge */}
              <div style={{
                background: `${job.color}18`, border: `1px solid ${job.color}44`,
                borderRadius: '20px', padding: '3px 10px',
                fontSize: '11px', color: job.color, fontWeight: 600,
                display: 'flex', alignItems: 'center', gap: '4px',
              }}>
                <span style={{
                  width: '5px', height: '5px', borderRadius: '50%',
                  background: job.color, display: 'inline-block',
                  animation: 'pulse 2s infinite',
                }} />
                LIVE
              </div>
            </div>

            <p style={{ color: '#64748B', fontSize: '13px', margin: '0 0 16px 0', lineHeight: 1.5 }}>
              {job.description}
            </p>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <code style={{
                fontSize: '11px', color: '#475569',
                background: 'rgba(0,0,0,0.3)', padding: '3px 8px', borderRadius: '4px',
              }}>
                {job.schedule}
              </code>
              {/* Only show manual trigger for non-trigger-based jobs */}
              {!['withdrawal_trigger', 'courier_trigger'].includes(job.id) && (
                <button
                  onClick={() => triggerRoutine(job.id)}
                  disabled={!!runningJob}
                  style={{
                    background: runningJob === job.id ? `${job.color}33` : 'rgba(255,255,255,0.06)',
                    border: `1px solid ${runningJob === job.id ? job.color : 'rgba(255,255,255,0.1)'}`,
                    color: runningJob === job.id ? job.color : '#94A3B8',
                    padding: '5px 12px', borderRadius: '6px', fontSize: '12px',
                    cursor: runningJob ? 'not-allowed' : 'pointer',
                    transition: 'all 0.2s',
                  }}
                >
                  {runningJob === job.id ? <><RefreshCw size={12} className="animate-spin" /> Running…</> : '▶ Run Now'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Automation Log */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h2 style={{ color: '#CBD5E1', fontSize: '16px', fontWeight: 600, margin: 0, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
          Automation Log <span style={{ color: '#475569', fontSize: '13px', fontWeight: 400, textTransform: 'none' }}>(Last 24 hours)</span>
        </h2>
        <span style={{ fontSize: '12px', color: '#475569' }}>
          {logs.length} events
        </span>
      </div>

      <div style={{
        background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)',
        borderRadius: '16px', overflow: 'hidden',
      }}>
        {loading ? (
          <div style={{ padding: '48px', textAlign: 'center', color: '#475569' }}>
            Loading automation log…
          </div>
        ) : logs.length === 0 ? (
          <div style={{ padding: '48px', textAlign: 'center' }}>
            <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'center', color: '#475569' }}><Bot size={48} /></div>
            <div style={{ color: '#475569', fontSize: '14px' }}>
              No automated actions in the last 24 hours.<br />
              The engine is running — actions appear here as they occur.
            </div>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                {['Time', 'Action', 'Entity', 'Details', 'Age'].map(h => (
                  <th key={h} style={{
                    padding: '12px 16px', textAlign: 'left',
                    fontSize: '11px', color: '#475569', textTransform: 'uppercase',
                    letterSpacing: '0.06em', fontWeight: 600,
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {logs.map((log, i) => (
                <tr key={log.id} style={{
                  borderBottom: i < logs.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                  transition: 'background 0.15s',
                }}>
                  <td style={{ padding: '12px 16px', fontSize: '12px', color: '#64748B', whiteSpace: 'nowrap' }}>
                    {formatTime(log.created_at)}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ color: '#E2E8F0', display: 'flex' }}>{ACTION_ICONS[log.action_type] || <Settings size={16} />}</span>
                      <span style={{ fontSize: '13px', color: '#E2E8F0', fontWeight: 500 }}>
                        {ACTION_LABELS[log.action_type] || log.action_type}
                      </span>
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{
                      fontSize: '11px', background: 'rgba(255,255,255,0.06)',
                      borderRadius: '4px', padding: '3px 8px', color: '#94A3B8',
                      textTransform: 'capitalize',
                    }}>
                      {log.entity_type}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px', maxWidth: '320px' }}>
                    <span style={{ fontSize: '12px', color: '#64748B', fontFamily: 'monospace' }}>
                      {log.details && typeof log.details === 'object'
                        ? Object.entries(log.details)
                            .slice(0, 3)
                            .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`)
                            .join(' · ')
                        : '—'}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px', fontSize: '12px', color: '#475569', whiteSpace: 'nowrap' }}>
                    {timeSince(log.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  )
}
