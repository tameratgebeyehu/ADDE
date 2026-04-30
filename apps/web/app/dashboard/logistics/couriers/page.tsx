'use client';

import { useState, useEffect } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  Truck, 
  Star, 
  MapPin, 
  Activity, 
  Zap, 
  ShieldCheck, 
  Clock,
  ChevronRight,
  Search,
  Filter,
  BarChart3,
  TrendingUp,
  AlertCircle
} from 'lucide-react';

export default function CourierManagementPage() {
  const [couriers, setCouriers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const supabase = createClientComponentClient();

  useEffect(() => {
    fetchCouriers();
  }, []);

  async function fetchCouriers() {
    const { data } = await supabase
      .from('courier_profiles')
      .select(`
        *,
        profiles:id (display_name, avatar_url, phone)
      `)
      .order('rating', { ascending: false });

    if (data) setCouriers(data);
    setLoading(false);
  }

  const filteredCouriers = couriers.filter(c => 
    c.profiles?.display_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.license_number?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-10 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2 text-accent">
            <Truck size={14} className="animate-bounce" />
            <span className="text-[10px] font-black tracking-[0.3em] uppercase">Logistics Fleet / Ops Console</span>
          </div>
          <h1 className="text-4xl font-headline font-black text-white uppercase tracking-tighter">Fleet Performance Hub</h1>
        </div>
        <div className="flex items-center gap-4">
           <div className="relative">
              <input 
                type="text"
                placeholder="Search fleet..."
                className="bg-white/5 border border-white/10 rounded-2xl px-12 py-3 text-white text-xs outline-none focus:border-primary transition-all w-64"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground/30" size={16} />
           </div>
           <button className="p-3 rounded-2xl bg-white/5 border border-white/10 text-foreground/40 hover:text-white transition-all">
              <Filter size={18} />
           </button>
        </div>
      </div>

      {/* Global Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
         <StatsCard label="Fleet Utilization" value="84%" sub="Active vs Total" icon={<Activity />} color="text-primary" />
         <StatsCard label="Avg. Delivery Time" value="28m" sub="-12% from last week" icon={<Clock />} color="text-accent" />
         <StatsCard label="Customer Rating" value="4.92" sub="Fleet-wide average" icon={<Star />} color="text-secondary" />
      </div>

      {/* Fleet List */}
      <div className="glass-panel rounded-[48px] border border-white/5 bg-white/[0.01] overflow-hidden">
         <div className="p-8 border-b border-white/5 flex justify-between items-center bg-white/[0.01]">
            <h3 className="text-xl font-headline font-black text-white uppercase tracking-tight">Personnel Roster</h3>
            <span className="text-[10px] font-bold text-foreground/30 uppercase">{filteredCouriers.length} Agents Online</span>
         </div>
         <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
               <thead>
                  <tr className="border-b border-white/5">
                     <th className="px-8 py-6 text-[10px] font-black text-foreground/30 uppercase tracking-widest">Agent</th>
                     <th className="px-8 py-6 text-[10px] font-black text-foreground/30 uppercase tracking-widest">Status</th>
                     <th className="px-8 py-6 text-[10px] font-black text-foreground/30 uppercase tracking-widest">Performance</th>
                     <th className="px-8 py-6 text-[10px] font-black text-foreground/30 uppercase tracking-widest">Deliveries</th>
                     <th className="px-8 py-6 text-[10px] font-black text-foreground/30 uppercase tracking-widest">Action</th>
                  </tr>
               </thead>
               <tbody>
                  {filteredCouriers.map((courier) => (
                    <tr key={courier.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors group">
                       <td className="px-8 py-6">
                          <div className="flex items-center gap-4">
                             <div className="w-12 h-12 rounded-2xl overflow-hidden border border-white/10 group-hover:scale-110 transition-transform">
                                <img src={courier.profiles?.avatar_url || "https://images.unsplash.com/photo-1633332755192-727a05c4013d?q=80&w=200&auto=format&fit=crop"} className="w-full h-full object-cover" />
                             </div>
                             <div>
                                <div className="text-sm font-bold text-white">{courier.profiles?.display_name}</div>
                                <div className="text-[10px] font-medium text-foreground/30">{courier.vehicle_type} • {courier.license_number}</div>
                             </div>
                          </div>
                       </td>
                       <td className="px-8 py-6">
                          <div className={`flex items-center gap-2 px-3 py-1 rounded-full border w-fit ${
                            courier.status === 'approved' ? 'bg-success/10 text-success border-success/20' : 'bg-warning/10 text-warning border-warning/20'
                          }`}>
                             <div className={`w-1.5 h-1.5 rounded-full ${courier.status === 'approved' ? 'bg-success' : 'bg-warning'}`} />
                             <span className="text-[9px] font-black uppercase tracking-widest">{courier.status}</span>
                          </div>
                       </td>
                       <td className="px-8 py-6">
                          <div className="space-y-2">
                             <div className="flex justify-between items-center w-32">
                                <span className="text-[9px] font-bold text-foreground/30 uppercase">Efficiency</span>
                                <span className="text-[9px] font-black text-white">{courier.speed_score}%</span>
                             </div>
                             <div className="w-32 h-1 bg-white/5 rounded-full overflow-hidden">
                                <div 
                                  className="h-full bg-accent rounded-full transition-all duration-1000" 
                                  style={{ width: `${courier.speed_score}%` }} 
                                />
                             </div>
                          </div>
                       </td>
                       <td className="px-8 py-6">
                          <div className="flex items-center gap-1 text-sm font-bold text-white">
                             {courier.total_deliveries}
                             <TrendingUp size={12} className="text-success" />
                          </div>
                          <div className="text-[9px] font-medium text-foreground/30 uppercase tracking-tighter">{courier.on_time_rate}% On Time</div>
                       </td>
                       <td className="px-8 py-6">
                          <button className="p-2 rounded-xl bg-white/5 text-foreground/40 hover:text-primary hover:bg-primary/10 transition-all">
                             <BarChart3 size={18} />
                          </button>
                       </td>
                    </tr>
                  ))}
               </tbody>
            </table>
         </div>
      </div>
    </div>
  );
}

function StatsCard({ label, value, sub, icon, color }: any) {
  return (
    <div className="glass-panel p-8 rounded-[40px] border border-white/5 bg-white/[0.01] group hover:bg-white/[0.03] transition-all">
       <div className={`p-4 rounded-2xl bg-white/5 w-fit mb-6 ${color} group-hover:scale-110 transition-transform`}>
          {icon}
       </div>
       <div className="flex flex-col">
          <span className="text-[10px] font-black text-foreground/30 uppercase tracking-[0.2em] mb-1">{label}</span>
          <span className="text-3xl font-headline font-black text-white tracking-tighter">{value}</span>
          <span className="text-[10px] font-medium text-foreground/20 mt-1 uppercase tracking-tight">{sub}</span>
       </div>
    </div>
  );
}
