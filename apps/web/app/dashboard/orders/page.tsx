'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Database, Order, Profile } from '@adde/supabase';
import { 
  Search, 
  CheckCircle2, 
  XCircle, 
  Eye, 
  Download,
  CreditCard,
  Truck,
  Clock
} from 'lucide-react';
import Link from 'next/link';
import { ORDER_STATUS_CONFIG } from '@adde/ui';

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const supabase = createClientComponentClient<Database>();

  useEffect(() => {
    async function loadOrders() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data: storeData } = await supabase
        .from('stores')
        .select('id')
        .eq('owner_id', session.user.id)
        .single();

      if (storeData) {
        const { data: ordersData } = await supabase
          .from('orders')
          .select(`
            *,
            profiles:buyer_id (display_name, phone),
            payment_proofs (id, status, proof_image_url),
            order_items (id, quantity, unit_price, products (title))
          `)
          .eq('store_id', storeData.id)
          .order('created_at', { ascending: false });
        
        if (ordersData) setOrders(ordersData);
      }
      setLoading(false);
    }

    loadOrders();
  }, []);

  const handleVerifyPayment = async (orderId: string, proofId: string, status: 'verified' | 'rejected') => {
    const { error } = await supabase
      .from('payment_proofs')
      .update({ status })
      .eq('id', proofId);

    if (!error) {
      if (status === 'verified') {
        await supabase
          .from('orders')
          .update({ status: 'confirmed' })
          .eq('id', orderId);
      }
      // Reload orders to reflect changes
      window.location.reload();
    }
  };

  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-headline font-extrabold mb-2">Order Management</h1>
        <p className="text-foreground/60">Track sales, verify payments, and manage shipping.</p>
      </div>

      {/* Filter Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <MiniStat label="Pending Payment" value={orders.filter(o => o.status === 'pending').length} icon={<Clock size={16} />} />
        <MiniStat label="Confirmed" value={orders.filter(o => o.status === 'confirmed').length} icon={<CheckCircle2 size={16} />} color="text-success" />
        <MiniStat label="In Transit" value={orders.filter(o => o.status === 'shipped').length} icon={<Truck size={16} />} color="text-accent" />
        <MiniStat label="Total Volume" value={`ETB ${orders.reduce((sum, o) => sum + o.total, 0).toLocaleString()}`} icon={<CreditCard size={16} />} />
      </div>

      {/* Orders Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-white/5 text-xs font-bold uppercase tracking-widest text-foreground/40">
              <th className="px-6 py-4">Order ID</th>
              <th className="px-6 py-4">Buyer</th>
              <th className="px-6 py-4">Items</th>
              <th className="px-6 py-4">Total</th>
              <th className="px-6 py-4">Payment</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center">
                  <div className="inline-block w-6 h-6 border-2 border-secondary border-t-transparent rounded-full animate-spin"></div>
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-foreground/40 italic">
                  No orders found.
                </td>
              </tr>
            ) : (
              orders.map((order) => {
                const statusConfig = ORDER_STATUS_CONFIG[order.status as keyof typeof ORDER_STATUS_CONFIG];
                const proof = order.payment_proofs?.[0];

                return (
                  <tr key={order.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-mono text-xs text-foreground/60">#{order.id.slice(0, 8)}</p>
                      <p className="text-[10px] text-foreground/30 mt-1">{new Date(order.created_at).toLocaleDateString()}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-bold">{order.profiles?.display_name || 'Guest'}</p>
                      <p className="text-xs text-foreground/40">{order.profiles?.phone}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="max-w-[200px]">
                        <p className="truncate font-medium">{order.order_items[0]?.products?.title}</p>
                        {order.order_items.length > 1 && (
                          <p className="text-[10px] text-accent font-bold mt-1">+{order.order_items.length - 1} MORE ITEMS</p>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-headline font-bold">ETB {order.total.toLocaleString()}</td>
                    <td className="px-6 py-4">
                      {proof ? (
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${
                            proof.status === 'verified' ? 'bg-success' : 
                            proof.status === 'rejected' ? 'bg-error' : 'bg-warning animate-pulse'
                          }`} />
                          <span className="text-xs capitalize font-medium">{proof.status}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-foreground/20 italic">No receipt</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider" style={{ backgroundColor: statusConfig.color + '20', color: statusConfig.color }}>
                        {statusConfig.label}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {proof && proof.status === 'pending' && (
                          <>
                            <button 
                              onClick={() => handleVerifyPayment(order.id, proof.id, 'verified')}
                              className="p-2 bg-success/10 text-success rounded-lg hover:bg-success hover:text-white transition-all" 
                              title="Verify Payment"
                            >
                              <CheckCircle2 size={16} />
                            </button>
                            <button 
                              onClick={() => handleVerifyPayment(order.id, proof.id, 'rejected')}
                              className="p-2 bg-error/10 text-error rounded-lg hover:bg-error hover:text-white transition-all" 
                              title="Reject Payment"
                            >
                              <XCircle size={16} />
                            </button>
                          </>
                        )}
                        <Link 
                          href={`/dashboard/orders/${order.id}`}
                          className="p-2 bg-white/5 text-foreground/60 rounded-lg hover:bg-white/10 hover:text-white transition-all"
                          title="View Details & Chat"
                        >
                          <Eye size={16} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function MiniStat({ label, value, icon, color = "text-foreground/40" }: { label: string; value: string | number; icon: React.ReactNode; color?: string }) {
  return (
    <div className="bg-surface-container/30 border border-white/10 p-4 rounded-xl flex items-center justify-between">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-widest text-foreground/40 mb-1">{label}</p>
        <p className="text-xl font-headline font-extrabold">{value}</p>
      </div>
      <div className={`${color} opacity-40`}>{icon}</div>
    </div>
  );
}
