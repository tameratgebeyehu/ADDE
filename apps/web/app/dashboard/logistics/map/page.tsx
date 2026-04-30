'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  Navigation, 
  MapPin, 
  Truck, 
  Activity, 
  Globe, 
  Shield, 
  Search,
  Maximize2,
  Minimize2,
  Zap
} from 'lucide-react';
import { format } from 'date-fns';

const ETHIOPIA_MAP_VIEWBOX = "0 0 1000 800";

export default function LogisticsMapPage() {
  const [couriers, setCouriers] = useState<any[]>([]);
  const [hubs, setHubs] = useState<any[]>([]);
  const [stats, setStats] = useState({ online: 0, moving: 0, pending: 0 });
  const [selectedNode, setSelectedNode] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const supabase = createClientComponentClient();

  useEffect(() => {
    fetchInitialData();
    
    // Real-time Courier Updates
    const channel = supabase
      .channel('live_logistics')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'courier_profiles' }, payload => {
        setCouriers(current => current.map(c => c.id === payload.new.id ? { ...c, ...payload.new } : c));
      })
      .subscribe();

    return () => { channel.unsubscribe(); };
  }, []);

  async function fetchInitialData() {
    const [courierRes, hubRes] = await Promise.all([
      supabase.from('courier_profiles').select('*, profiles:id(display_name, avatar_url)').eq('is_online', true),
      supabase.from('logistics_hubs').select('*')
    ]);

    if (courierRes.data) setCouriers(courierRes.data);
    if (hubRes.data) setHubs(hubRes.data);
    
    setStats({
      online: courierRes.data?.length || 0,
      moving: courierRes.data?.filter(c => c.last_location_lat).length || 0,
      pending: 42 // Mock
    });
    setLoading(false);
  }

  // Projection logic (Simulated for SVG)
  // Ethiopia Bounds: Lat 3-15, Lng 33-48
  const project = (lat: number, lng: number) => {
    if (!lat || !lng) return { x: 500, y: 400 };
    const x = ((lng - 33) / (48 - 33)) * 1000;
    const y = 800 - ((lat - 3) / (15 - 3)) * 800;
    return { x, y };
  };

  return (
    <div className="h-screen bg-[#050505] flex flex-col overflow-hidden text-white font-sans">
      {/* HUD Header */}
      <div className="p-6 border-b border-white/5 flex justify-between items-center bg-[#080808]">
        <div className="flex items-center gap-4">
           <div className="w-10 h-10 rounded-xl bg-accent/20 flex items-center justify-center text-accent border border-accent/20">
              <Globe size={24} className="animate-spin-slow" />
           </div>
           <div>
              <h1 className="text-xl font-headline font-black tracking-tight flex items-center gap-2">
                Logistics Global Pulse
                <span className="text-[10px] bg-secondary text-white px-2 py-0.5 rounded font-black uppercase tracking-widest">Live</span>
              </h1>
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-foreground/20">Real-time Regional Network Topology</p>
           </div>
        </div>

        <div className="flex items-center gap-8">
           <HUDMetric icon={<Activity size={14} />} label="Active Fleet" value={stats.online} color="text-secondary" />
           <HUDMetric icon={<Truck size={14} />} label="Live In-Transit" value={stats.moving} color="text-success" />
           <HUDMetric icon={<Zap size={14} />} label="Network Efficiency" value="98.4%" color="text-warning" />
        </div>
      </div>

      <div className="flex-1 flex relative">
        {/* Sidebar Intelligence */}
        <div className="w-80 border-r border-white/5 bg-[#080808]/50 backdrop-blur-xl p-6 z-20 overflow-y-auto">
           <div className="space-y-8">
              <div>
                 <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-4 flex items-center gap-2">
                    <Navigation size={12} />
                    Active Courier Nodes
                 </h3>
                 <div className="space-y-2">
                    {couriers.map(c => (
                      <button 
                        key={c.id} 
                        onClick={() => setSelectedNode(c)}
                        className={`w-full p-4 rounded-2xl border text-left transition-all group ${selectedNode?.id === c.id ? 'bg-secondary/10 border-secondary/30' : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.05]'}`}
                      >
                         <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-white/40 group-hover:text-secondary transition-colors">
                               <Truck size={16} />
                            </div>
                            <div className="flex-1">
                               <p className="text-xs font-bold text-white group-hover:text-secondary transition-colors">{c.profiles?.display_name}</p>
                               <p className="text-[9px] font-black text-white/20 uppercase tracking-tighter">Lat: {c.last_location_lat?.toFixed(4)} • Lng: {c.last_location_lng?.toFixed(4)}</p>
                            </div>
                         </div>
                      </button>
                    ))}
                 </div>
              </div>

              <div>
                 <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-4 flex items-center gap-2">
                    <MapPin size={12} />
                    Regional Hub Status
                 </h3>
                 <div className="space-y-4">
                    {hubs.map(h => (
                      <div key={h.id} className="flex items-center justify-between">
                         <div className="flex items-center gap-3">
                            <div className="w-2 h-2 rounded-full bg-success shadow-[0_0_8px_rgba(34,197,94,0.5)]" />
                            <span className="text-xs font-bold text-white/60">{h.name}</span>
                         </div>
                         <span className="text-[10px] font-black text-white/20 uppercase tracking-widest">{h.city}</span>
                      </div>
                    ))}
                 </div>
              </div>
           </div>
        </div>

        {/* The Live Map View */}
        <div className="flex-1 bg-[#050505] relative overflow-hidden">
           {/* Grid Background */}
           <div className="absolute inset-0 opacity-10 pointer-events-none" 
                style={{ backgroundImage: 'radial-gradient(circle, #333 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

           {/* Map Visualization */}
           <svg viewBox={ETHIOPIA_MAP_VIEWBOX} className="w-full h-full p-20 select-none">
              <defs>
                 <radialGradient id="hubGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                 </radialGradient>
              </defs>

              {/* Hub Connections (Lines) */}
              {selectedNode && (
                <line 
                  x1={project(selectedNode.last_location_lat, selectedNode.last_location_lng).x}
                  y1={project(selectedNode.last_location_lat, selectedNode.last_location_lng).y}
                  x2={project(9.03, 38.74).x} // Addis Ababa Center
                  y2={project(9.03, 38.74).y}
                  stroke="var(--secondary)"
                  strokeWidth="1"
                  strokeDasharray="5,5"
                  opacity="0.3"
                />
              )}

              {/* Hubs */}
              {hubs.map(h => {
                const { x, y } = project(9.03, 38.74); // Simplified projection for hubs
                return (
                  <g key={h.id}>
                     <circle cx={x} cy={y} r="20" fill="url(#hubGlow)" className="animate-pulse" />
                     <circle cx={x} cy={y} r="3" fill="var(--accent)" />
                  </g>
                )
              })}

              {/* Active Couriers */}
              {couriers.map(c => {
                const { x, y } = project(c.last_location_lat, c.last_location_lng);
                const isSelected = selectedNode?.id === c.id;
                return (
                  <g key={c.id} onClick={() => setSelectedNode(c)} className="cursor-pointer group">
                     {isSelected && (
                        <circle cx={x} cy={y} r="30" fill="none" stroke="var(--secondary)" strokeWidth="1" strokeDasharray="4,4" className="animate-spin-slow" />
                     )}
                     <circle cx={x} cy={y} r={isSelected ? 10 : 6} fill="var(--secondary)" className="group-hover:r-10 transition-all duration-300" />
                     <circle cx={x} cy={y} r={isSelected ? 15 : 10} fill="none" stroke="var(--secondary)" strokeOpacity="0.3" />
                  </g>
                )
              })}
           </svg>

           {/* HUD Overlays */}
           <div className="absolute top-8 right-8 space-y-4">
              <div className="glass-panel p-4 rounded-2xl border border-white/10 bg-black/40 backdrop-blur-md">
                 <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-white/40">
                    <Shield size={12} className="text-success" />
                    Security Protocol: ACTIVE
                 </div>
              </div>
           </div>

           {/* Details Panel (Overlay) */}
           {selectedNode && (
             <div className="absolute bottom-8 left-8 right-8 glass-panel p-8 rounded-[32px] border border-secondary/30 bg-black/80 backdrop-blur-2xl animate-in slide-in-from-bottom-10 duration-500">
                <div className="flex justify-between items-center">
                   <div className="flex items-center gap-6">
                      <div className="w-16 h-16 rounded-2xl bg-secondary/10 border border-secondary/20 flex items-center justify-center text-secondary">
                         <Truck size={32} />
                      </div>
                      <div>
                         <h2 className="text-2xl font-headline font-black text-white">{selectedNode.profiles?.display_name}</h2>
                         <div className="flex items-center gap-4 mt-2">
                            <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-secondary">
                               <div className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
                               In Transit
                            </span>
                            <span className="text-[10px] font-black uppercase tracking-widest text-white/20">Vehicle: {selectedNode.vehicle_type}</span>
                            <span className="text-[10px] font-black uppercase tracking-widest text-white/20">Rating: ★ {selectedNode.rating}</span>
                         </div>
                      </div>
                   </div>
                   
                   <div className="flex gap-4">
                      <button className="px-6 py-3 rounded-xl bg-white/5 text-white text-xs font-black uppercase tracking-widest hover:bg-white/10 transition-all">
                         View Assignments
                      </button>
                      <button onClick={() => setSelectedNode(null)} className="p-3 rounded-xl bg-white/5 text-white/40 hover:text-white transition-all">
                         <Minimize2 size={20} />
                      </button>
                   </div>
                </div>
             </div>
           )}
        </div>
      </div>
    </div>
  );
}

function HUDMetric({ icon, label, value, color }: any) {
  return (
    <div className="text-right">
       <div className={`flex items-center justify-end gap-2 text-[9px] font-black uppercase tracking-widest ${color}`}>
          {icon}
          {label}
       </div>
       <div className="text-xl font-headline font-black text-white">{value}</div>
    </div>
  );
}
