'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  Package, 
  MapPin, 
  Clock, 
  Truck, 
  CheckCircle2, 
  ChevronLeft,
  User,
  Store,
  CreditCard,
  Zap,
  Info
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ORDER_STATUS_CONFIG } from '@adde/ui';
import OrderChat from '@/components/dashboard/OrderChat';

export default function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const supabase = createClientComponentClient();

  useEffect(() => {
    async function loadOrder() {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user);

      const { data } = await supabase
        .from('orders')
        .select(`
          *,
          buyer:profiles!buyer_id (display_name, phone, avatar_url),
          courier:courier_profiles (
            id,
            profiles:id (display_name, avatar_url),
            vehicle_type,
            license_number
          ),
          items:order_items (
            id,
            quantity,
            unit_price,
            product:product_id (title, images)
          ),
          hub:logistics_hubs (name, city)
        `)
        .eq('id', id)
        .single();
      
      setOrder(data);
      setLoading(false);
    }

    loadOrder();
  }, [id]);

  if (loading) return <div className="p-20 text-center"><div className="w-10 h-10 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto" /></div>;
  if (!order) return <div className="p-20 text-center text-foreground/40">Order not found</div>;

  const statusConfig = ORDER_STATUS_CONFIG[order.status as keyof typeof ORDER_STATUS_CONFIG];

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-10 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="flex items-center gap-6">
          <Link href="/dashboard/orders" className="p-3 rounded-2xl bg-white/5 hover:bg-white/10 text-foreground/40 hover:text-white transition-all">
            <ChevronLeft size={20} />
          </Link>
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Package size={14} className="text-accent" />
              <span className="text-[10px] font-black tracking-[0.3em] uppercase text-accent">Order Fulfillment</span>
            </div>
            <h1 className="text-3xl font-headline font-black text-white">Order #{order.id.slice(0, 8).toUpperCase()}</h1>
          </div>
        </div>
        <div className={`px-6 py-3 rounded-2xl flex items-center gap-3 border`} style={{ backgroundColor: statusConfig.color + '10', borderColor: statusConfig.color + '30' }}>
           <div className="w-2.5 h-2.5 rounded-full animate-pulse" style={{ backgroundColor: statusConfig.color }} />
           <span className="font-headline font-black text-sm uppercase tracking-widest" style={{ color: statusConfig.color }}>{statusConfig.label}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Left Column: Details & Items */}
        <div className="lg:col-span-2 space-y-10">
          
          {/* Order Roadmap */}
          <div className="glass-panel p-8 rounded-[40px] border border-white/5 bg-white/[0.01]">
             <div className="flex justify-between items-center mb-10">
                <h3 className="text-lg font-headline font-black text-white uppercase tracking-tight">Delivery Roadmap</h3>
                <span className="text-[10px] font-bold text-foreground/30 uppercase tracking-[0.2em]">ETD: Tomorrow, 2 PM</span>
             </div>
             <div className="flex flex-col md:flex-row gap-4 relative">
                {['pending', 'confirmed', 'shipped', 'delivered'].map((step, i) => {
                  const isCompleted = ['pending', 'confirmed', 'shipped', 'delivered'].indexOf(order.status) >= i;
                  const stepLabel = ORDER_STATUS_CONFIG[step as keyof typeof ORDER_STATUS_CONFIG]?.label;
                  return (
                    <div key={step} className="flex-1 flex flex-col items-center gap-4 relative z-10">
                       <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border-2 transition-all ${isCompleted ? 'bg-accent border-accent text-white shadow-lg shadow-accent/20' : 'bg-white/5 border-white/5 text-foreground/20'}`}>
                          {i === 0 && <Clock size={20} />}
                          {i === 1 && <CheckCircle2 size={20} />}
                          {i === 2 && <Truck size={20} />}
                          {i === 3 && <Package size={20} />}
                       </div>
                       <div className="text-center">
                          <p className={`text-[10px] font-black uppercase tracking-tight ${isCompleted ? 'text-white' : 'text-foreground/20'}`}>{stepLabel}</p>
                          <p className="text-[9px] text-foreground/20 font-bold mt-1">
                             {isCompleted ? format(new Date(order.created_at), 'MMM d, HH:mm') : 'Waiting...'}
                          </p>
                       </div>
                       {i < 3 && (
                         <div className="hidden md:block absolute top-7 left-[calc(50%+28px)] w-[calc(100%-56px)] h-0.5 bg-white/5">
                            <div className={`h-full bg-accent transition-all duration-1000 ${isCompleted ? 'w-full' : 'w-0'}`} />
                         </div>
                       )}
                    </div>
                  )
                })}
             </div>
          </div>

          {/* Items Section */}
          <div className="glass-panel p-8 rounded-[40px] border border-white/5 bg-white/[0.01]">
            <h3 className="text-lg font-headline font-black text-white uppercase tracking-tight mb-8">Cart Inventory</h3>
            <div className="space-y-6">
              {order.items.map((item: any) => (
                <div key={item.id} className="flex items-center gap-6 p-4 rounded-3xl hover:bg-white/[0.03] transition-all group">
                   <div className="w-20 h-20 rounded-2xl bg-white/5 overflow-hidden border border-white/5">
                      <img src={item.product?.images?.[0] || 'https://via.placeholder.com/150'} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                   </div>
                   <div className="flex-1">
                      <h4 className="font-bold text-white text-lg">{item.product?.title}</h4>
                      <p className="text-xs text-foreground/40 mt-1 font-medium">Quantity: {item.quantity}</p>
                   </div>
                   <div className="text-right">
                      <p className="text-lg font-headline font-black text-white">ETB {item.unit_price.toLocaleString()}</p>
                      <p className="text-[10px] text-accent font-black uppercase tracking-widest mt-1">Subtotal: ETB {(item.unit_price * item.quantity).toLocaleString()}</p>
                   </div>
                </div>
              ))}
            </div>
            
            <div className="mt-10 pt-8 border-t border-white/5 flex justify-between items-end">
               <div className="space-y-2">
                  <div className="flex items-center gap-2 text-foreground/40 text-xs">
                     <CreditCard size={14} />
                     <span>Payment via Wallet/Telebirr</span>
                  </div>
                  <div className="flex items-center gap-2 text-foreground/40 text-xs">
                     <Truck size={14} />
                     <span>Shipping Fee: ETB {order.shipping_fee || 0}</span>
                  </div>
               </div>
               <div className="text-right">
                  <p className="text-xs font-black text-foreground/30 uppercase tracking-[0.2em] mb-1">Grand Total</p>
                  <p className="text-4xl font-headline font-black text-white">ETB {order.total.toLocaleString()}</p>
               </div>
            </div>
          </div>
        </div>

        {/* Right Column: Participants & Chat */}
        <div className="space-y-10">
          {/* Participants Cards */}
          <div className="space-y-6">
             {/* Buyer Info */}
             <div className="glass-panel p-6 rounded-[32px] border border-white/5 bg-white/[0.01]">
                <div className="flex items-center gap-4">
                   <div className="w-12 h-12 rounded-2xl bg-accent/10 flex items-center justify-center text-accent border border-accent/20">
                      <User size={20} />
                   </div>
                   <div className="flex-1">
                      <p className="text-[10px] font-black text-foreground/30 uppercase tracking-widest mb-0.5">Customer</p>
                      <h4 className="font-bold text-white">{order.buyer?.display_name || 'Valued Guest'}</h4>
                   </div>
                   <button className="p-2 rounded-xl bg-white/5 text-foreground/40 hover:text-white"><Phone size={16} /></button>
                </div>
             </div>

             {/* Courier Info */}
             <div className="glass-panel p-6 rounded-[32px] border border-white/5 bg-white/[0.01]">
                {order.courier ? (
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-secondary/10 flex items-center justify-center text-secondary border border-secondary/20">
                        <Truck size={20} />
                    </div>
                    <div className="flex-1">
                        <p className="text-[10px] font-black text-foreground/30 uppercase tracking-widest mb-0.5">Assigned Courier</p>
                        <h4 className="font-bold text-white">{order.courier.profiles?.display_name}</h4>
                        <p className="text-[10px] text-secondary font-black uppercase mt-1">{order.courier.vehicle_type}</p>
                    </div>
                    <button className="p-2 rounded-xl bg-white/5 text-foreground/40 hover:text-white"><Phone size={16} /></button>
                  </div>
                ) : (
                  <div className="flex items-center gap-4 opacity-40 italic">
                     <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center"><Info size={20} /></div>
                     <p className="text-xs font-bold">Awaiting Courier Assignment</p>
                  </div>
                )}
             </div>
          </div>

          {/* Chat Component */}
          <OrderChat orderId={order.id} currentUserId={currentUser?.id} />
        </div>
      </div>
    </div>
  );
}
