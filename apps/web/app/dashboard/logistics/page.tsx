'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  Truck, 
  Plus, 
  Edit2, 
  Check, 
  X, 
  MapPin, 
  Clock, 
  DollarSign,
  TrendingUp,
  AlertCircle,
  Activity,
  Package,
  Navigation,
  Globe,
  Settings,
  ChevronRight,
  ShieldCheck,
  Search,
  Filter
} from 'lucide-react';
import { format } from 'date-fns';

export default function LogisticsCommandCenter() {
  const [zones, setZones] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [hubs, setHubs] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'monitor' | 'zones'>('monitor');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<any>({});
  
  const [isTrackingModalOpen, setIsTrackingModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [trackingStatus, setTrackingStatus] = useState('arrived');
  const [selectedHub, setSelectedHub] = useState('');
  const [trackingDescription, setTrackingDescription] = useState('');
  const [recording, setRecording] = useState(false);

  const supabase = createClientComponentClient();

  useEffect(() => {
    fetchData();

    const channel = supabase
      .channel('logistics_live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
        fetchData();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'logistics_tracking_events' }, (payload) => {
        setEvents(prev => [payload.new, ...prev].slice(0, 50));
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function fetchData() {
    setLoading(true);
    const [z, o, h, e] = await Promise.all([
      supabase.from('shipping_zones').select('*').order('name', { ascending: true }),
      supabase.from('orders')
        .select('*, profiles:buyer_id(display_name), stores(name, is_pro)')
        .in('status', ['shipped', 'delivered', 'pending_pickup', 'out_for_delivery'])
        .order('updated_at', { ascending: false })
        .limit(20),
      supabase.from('logistics_hubs').select('*').eq('is_active', true),
      supabase.from('logistics_tracking_events')
        .select('*, logistics_hubs(name, city)')
        .order('created_at', { ascending: false })
        .limit(30)
    ]);
    
    if (z.data) setZones(z.data);
    if (o.data) setOrders(o.data);
    if (h.data) setHubs(h.data);
    if (e.data) setEvents(e.data);
    setLoading(false);
  }

  const handleUpdateZone = async (id: string) => {
    const { error } = await supabase
      .from('shipping_zones')
      .update({
        base_fee: parseFloat(editValues.base_fee),
        per_kg_fee: parseFloat(editValues.per_kg_fee),
        estimated_days_min: parseInt(editValues.estimated_days_min),
        estimated_days_max: parseInt(editValues.estimated_days_max),
        is_active: editValues.is_active
      })
      .eq('id', id);

    if (!error) {
      setEditingId(null);
      fetchData();
    }
  };

  const handleRecordEvent = async () => {
    if (!selectedOrder || !selectedHub) return;
    setRecording(true);
    const { error } = await supabase.rpc('record_tracking_event', {
      p_order_id: selectedOrder.id,
      p_hub_id: selectedHub,
      p_status: trackingStatus,
      p_description: trackingDescription
    });

    if (!error) {
      setIsTrackingModalOpen(false);
      setTrackingDescription('');
      fetchData();
    }
    setRecording(false);
  };

  return (
    <div className="p-8 max-w-[1600px] mx-auto space-y-8 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Navigation size={16} className="text-secondary animate-pulse" />
            <span className="text-[10px] font-black tracking-[0.3em] uppercase text-secondary">Logistics Protocol / Live</span>
          </div>
          <h1 className="text-4xl font-headline font-black text-white">Logistics Terminal</h1>
        </div>

        <div className="flex bg-white/5 p-1 rounded-2xl border border-white/10">
          <button 
            onClick={() => setActiveTab('monitor')}
            className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'monitor' ? 'bg-secondary text-white' : 'text-white/40 hover:text-white'}`}
          >
            Live Monitor
          </button>
          <button 
            onClick={() => setActiveTab('zones')}
            className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'zones' ? 'bg-secondary text-white' : 'text-white/40 hover:text-white'}`}
          >
            Zone Protocols
          </button>
        </div>
      </div>

      {activeTab === 'monitor' ? (
        <div className="space-y-8">
          {/* Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <LogMetric icon={<Package />} label="In Transit" value={orders.filter(o => o.status === 'shipped' || o.status === 'out_for_delivery').length} sub="Real-time volume" color="secondary" />
            <LogMetric icon={<Clock />} label="Avg Delivery" value="2.4 Days" sub="Last 30 days" color="accent" />
            <LogMetric icon={<MapPin />} label="Active Zones" value={zones.filter(z => z.is_active).length} sub="Ethiopia Regions" color="success" />
            <LogMetric icon={<Activity />} label="Courier Load" value="Optimal" sub="All nodes green" color="success" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Live Delivery Feed */}
            <div className="lg:col-span-2 glass-panel rounded-3xl border border-white/5 flex flex-col h-[600px] overflow-hidden">
              <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/[0.01]">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-secondary/10 rounded-lg text-secondary">
                    <Truck size={18} />
                  </div>
                  <div>
                    <h2 className="text-lg font-headline font-bold text-white">Delivery Pipeline</h2>
                    <p className="text-[10px] text-foreground/40 font-bold uppercase tracking-widest">Global Order Transit</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/20" size={12} />
                    <input type="text" placeholder="Search Order..." className="bg-white/5 border border-white/10 rounded-xl py-2 pl-9 pr-4 text-[10px] text-white outline-none focus:ring-1 focus:ring-secondary w-40" />
                  </div>
                  <button className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/40"><Filter size={14} /></button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar p-0">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-white/[0.02]">
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground/40 border-b border-white/5">Order ID</th>
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground/40 border-b border-white/5">Store</th>
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground/40 border-b border-white/5">Destination</th>
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground/40 border-b border-white/5">Status</th>
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground/40 border-b border-white/5"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {orders.map((order) => {
                      const isPro = order.stores?.is_pro;
                      return (
                        <tr key={order.id} className={`hover:bg-white/[0.01] transition-all group ${isPro ? 'bg-accent/[0.02]' : ''}`}>
                          <td className="px-6 py-4 font-mono text-[10px] text-white/60">
                            <div className="flex items-center gap-2">
                              #{order.id.slice(0, 8)}
                              {isPro && (
                                <span className="p-1 rounded-md bg-accent/20 text-accent" title="Pro Priority Dispatch">
                                  <Zap size={10} fill="currentColor" />
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-xs font-bold text-white flex items-center gap-2">
                              {order.stores?.name}
                              {isPro && <span className="text-[8px] font-black uppercase text-accent border border-accent/30 px-1 rounded">Pro</span>}
                            </p>
                            <p className="text-[10px] text-white/20">Seller Profile</p>
                          </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <MapPin size={10} className="text-secondary" />
                            <span className="text-xs text-white/60">{order.shipping_address?.region || 'Addis Ababa'}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded-full text-[9px] font-black uppercase tracking-tighter ${
                            order.status === 'delivered' ? 'bg-success/20 text-success' :
                            order.status === 'shipped' ? 'bg-secondary/20 text-secondary' : 'bg-warning/20 text-warning'
                          }`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button 
                            onClick={() => {
                              setSelectedOrder(order);
                              setIsTrackingModalOpen(true);
                            }}
                            className="p-2 rounded-lg bg-white/5 text-white/20 group-hover:text-secondary group-hover:bg-secondary/10 transition-all flex items-center gap-2"
                          >
                            <span className="text-[10px] font-black uppercase tracking-widest hidden group-hover:block">Track</span>
                            <ChevronRight size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Regional Pulse */}
            <div className="space-y-8">
              <div className="glass-panel p-8 rounded-3xl border border-white/5 bg-gradient-to-br from-white/[0.03] to-transparent">
                <div className="flex items-center gap-3 mb-8">
                  <div className="w-2 h-2 rounded-full bg-secondary animate-ping" />
                  <span className="text-[10px] font-black tracking-widest text-foreground/40 uppercase">Network Heatmap</span>
                </div>
                <div className="space-y-6">
                  <RegionPulse label="Addis Ababa" value="64%" color="secondary" />
                  <RegionPulse label="Bahir Dar" value="12%" color="accent" />
                  <RegionPulse label="Adama" value="9%" color="accent" />
                  <RegionPulse label="Mekelle" value="4%" color="warning" />
                  <RegionPulse label="Other" value="11%" color="white/20" />
                </div>
              </div>

              {/* Courier Status */}
              <div className="glass-panel p-6 rounded-3xl border border-white/10">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-sm font-headline font-black text-white uppercase tracking-wider">Carrier Integrity</h2>
                  <ShieldCheck size={16} className="text-success" />
                </div>
                <div className="space-y-4">
                  <CarrierItem name="Ethio-Post" load="High" status="Online" />
                  <CarrierItem name="ADDE Express" load="Normal" status="Online" />
                  <CarrierItem name="Private Node 4" load="Low" status="Maintenance" />
                </div>
              </div>

              {/* Protocol Stream */}
              <div className="glass-panel p-6 rounded-3xl border border-white/5 bg-white/[0.01] flex flex-col h-[300px]">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-sm font-headline font-black text-white uppercase tracking-wider">Protocol Stream</h2>
                  <Activity size={14} className="text-secondary animate-pulse" />
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4">
                  {events.length > 0 ? events.map((event) => (
                    <div key={event.id} className="flex gap-3 relative pb-4">
                      <div className="absolute left-1.5 top-5 bottom-0 w-[1px] bg-white/5" />
                      <div className={`w-3 h-3 rounded-full mt-1 border-2 border-black z-10 ${
                        event.status === 'dispatched' ? 'bg-secondary' :
                        event.status === 'arrived' ? 'bg-success' : 'bg-warning'
                      }`} />
                      <div className="flex-1">
                        <div className="flex justify-between items-start">
                          <p className="text-[10px] font-black text-white uppercase tracking-widest">{event.status}</p>
                          <span className="text-[8px] text-white/20">{format(new Date(event.created_at), 'HH:mm')}</span>
                        </div>
                        <p className="text-[9px] text-white/40 mt-0.5">Hub: {event.logistics_hubs?.name || 'Local Node'}</p>
                        <p className="text-[10px] text-foreground/60 font-bold mt-1">Order #{event.order_id.slice(0, 8)}</p>
                      </div>
                    </div>
                  )) : (
                    <div className="flex flex-col items-center justify-center h-full opacity-20">
                      <Clock size={32} />
                      <p className="text-[10px] font-black uppercase mt-2">No activity</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in slide-in-from-bottom-4 duration-500">
          {zones.map((zone) => (
            <div key={zone.id} className={`glass-panel p-6 rounded-3xl border border-white/5 transition-all ${editingId === zone.id ? 'ring-2 ring-secondary bg-secondary/5' : 'bg-white/[0.02] hover:bg-white/[0.04]'}`}>
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${zone.is_active ? 'bg-secondary/10 text-secondary' : 'bg-white/5 text-white/20'}`}>
                    <Globe size={24} />
                  </div>
                  <div>
                    <h3 className="font-headline font-black text-lg text-white">{zone.name}</h3>
                    <p className="text-[9px] font-black uppercase tracking-widest text-white/20">Protocol Node {zone.id.slice(0,4)}</p>
                  </div>
                </div>
                
                {editingId === zone.id ? (
                  <div className="flex gap-2">
                    <button onClick={() => handleUpdateZone(zone.id)} className="p-2 bg-success text-white rounded-xl hover:brightness-110 shadow-lg shadow-success/20"><Check size={18} /></button>
                    <button onClick={() => setEditingId(null)} className="p-2 bg-white/10 text-white rounded-xl hover:bg-white/20"><X size={18} /></button>
                  </div>
                ) : (
                  <button onClick={() => {
                    setEditingId(zone.id);
                    setEditValues({ ...zone });
                  }} className="p-2.5 bg-white/5 hover:bg-white/10 text-white/40 hover:text-white rounded-xl transition-all border border-white/5">
                    <Settings size={18} />
                  </button>
                )}
              </div>

              <div className="space-y-3">
                <ZoneStat label="Base Fee" value={editingId === zone.id ? 
                  <input type="number" className="w-20 bg-black/40 rounded-lg text-right px-2" value={editValues.base_fee} onChange={e => setEditValues({...editValues, base_fee: e.target.value})} /> 
                  : `ETB ${zone.base_fee}`} color="secondary" />
                <ZoneStat label="Per KG" value={editingId === zone.id ? 
                  <input type="number" className="w-20 bg-black/40 rounded-lg text-right px-2" value={editValues.per_kg_fee} onChange={e => setEditValues({...editValues, per_kg_fee: e.target.value})} /> 
                  : `ETB ${zone.per_kg_fee}`} />
                <ZoneStat label="ETA" value={editingId === zone.id ? 
                  <div className="flex gap-1"><input type="number" className="w-10 bg-black/40 rounded-lg text-center" value={editValues.estimated_days_min} onChange={e => setEditValues({...editValues, estimated_days_min: e.target.value})} />-<input type="number" className="w-10 bg-black/40 rounded-lg text-center" value={editValues.estimated_days_max} onChange={e => setEditValues({...editValues, estimated_days_max: e.target.value})} /></div> 
                  : `${zone.estimated_days_min}-${zone.estimated_days_max} Days`} />
              </div>

              {editingId === zone.id && (
                <div className="mt-6 pt-6 border-t border-white/5 flex items-center justify-between">
                  <span className="text-[10px] font-black text-white/40 uppercase">Active State</span>
                  <button 
                    onClick={() => setEditValues({...editValues, is_active: !editValues.is_active})}
                    className={`w-12 h-6 rounded-full p-1 transition-all ${editValues.is_active ? 'bg-secondary' : 'bg-white/10'}`}
                  >
                    <div className={`w-4 h-4 bg-white rounded-full transition-all ${editValues.is_active ? 'translate-x-6' : 'translate-x-0'}`} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Tracking Modal */}
      {isTrackingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setIsTrackingModalOpen(false)} />
          <div className="relative glass-panel w-full max-w-md rounded-3xl border border-white/10 overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-white/5 bg-white/[0.02]">
              <h3 className="text-xl font-headline font-black text-white">Record Tracking Protocol</h3>
              <p className="text-[10px] text-white/40 font-bold uppercase tracking-[0.2em] mt-1">Order #{selectedOrder?.id.slice(0, 8)}</p>
            </div>

            <div className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-white/40 px-1">Logistics Hub</label>
                <select 
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm text-white outline-none focus:ring-2 focus:ring-secondary/20 appearance-none"
                  value={selectedHub}
                  onChange={(e) => setSelectedHub(e.target.value)}
                >
                  <option value="" disabled className="bg-black">Select Destination Hub</option>
                  {hubs.map(hub => (
                    <option key={hub.id} value={hub.id} className="bg-black">{hub.name} ({hub.city})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-white/40 px-1">Transit Status</label>
                <div className="grid grid-cols-2 gap-2">
                  {['arrived', 'sorting', 'dispatched', 'out_for_delivery'].map(status => (
                    <button
                      key={status}
                      onClick={() => setTrackingStatus(status)}
                      className={`py-3 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${trackingStatus === status ? 'bg-secondary border-secondary text-white shadow-lg shadow-secondary/20' : 'bg-white/5 border-white/10 text-white/40 hover:bg-white/10'}`}
                    >
                      {status.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-white/40 px-1">Forensic Note (Optional)</label>
                <textarea 
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm text-white outline-none focus:ring-2 focus:ring-secondary/20 h-24"
                  placeholder="e.g. Cleared customs, Package integrity verified..."
                  value={trackingDescription}
                  onChange={(e) => setTrackingDescription(e.target.value)}
                />
              </div>

              <div className="flex gap-4 pt-4">
                <button 
                  onClick={() => setIsTrackingModalOpen(false)}
                  className="flex-1 py-4 rounded-2xl bg-white/5 text-white/40 text-xs font-black uppercase tracking-widest hover:bg-white/10"
                >
                  Abort
                </button>
                <button 
                  onClick={handleRecordEvent}
                  disabled={recording || !selectedHub}
                  className="flex-2 py-4 rounded-2xl bg-secondary text-white text-xs font-black uppercase tracking-widest hover:brightness-110 shadow-xl shadow-secondary/20 disabled:opacity-50"
                >
                  {recording ? 'Deploying...' : 'Confirm Entry'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function LogMetric({ icon, label, value, sub, color }: any) {
  const colorMap = {
    secondary: 'text-secondary bg-secondary/10',
    accent: 'text-accent bg-accent/10',
    success: 'text-success bg-success/10'
  };
  return (
    <div className="glass-panel p-6 rounded-3xl border border-white/5 bg-white/[0.01]">
      <div className={`p-3 rounded-2xl w-fit mb-6 ${colorMap[color as keyof typeof colorMap]}`}>
        {icon}
      </div>
      <p className="text-[10px] font-black uppercase tracking-widest text-foreground/40 mb-1">{label}</p>
      <h3 className="text-3xl font-headline font-black text-white mb-1">{value}</h3>
      <p className="text-xs text-foreground/30 font-medium">{sub}</p>
    </div>
  );
}

function RegionPulse({ label, value, color }: any) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center px-1">
        <span className="text-xs font-bold text-white/60">{label}</span>
        <span className="text-xs font-mono font-bold text-white">{value}</span>
      </div>
      <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
        <div className={`h-full bg-${color}`} style={{ width: value }} />
      </div>
    </div>
  );
}

function CarrierItem({ name, load, status }: any) {
  return (
    <div className="flex items-center justify-between p-3 bg-white/[0.02] rounded-xl border border-white/5">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-white/40">
          <Truck size={14} />
        </div>
        <div>
          <p className="text-xs font-bold text-white">{name}</p>
          <p className="text-[9px] text-white/20 uppercase font-black">Load: {load}</p>
        </div>
      </div>
      <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full ${status === 'Online' ? 'bg-success/20 text-success' : 'bg-warning/20 text-warning'}`}>
        {status}
      </span>
    </div>
  );
}

function ZoneStat({ label, value, color }: any) {
  return (
    <div className="flex justify-between items-center p-3 bg-white/[0.03] rounded-xl">
      <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">{label}</span>
      <span className={`text-sm font-bold ${color === 'secondary' ? 'text-secondary' : 'text-white'}`}>{value}</span>
    </div>
  );
}
