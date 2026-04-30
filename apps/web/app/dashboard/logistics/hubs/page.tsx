'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  MapPin, 
  Plus, 
  Trash2, 
  Edit3, 
  Search, 
  Navigation, 
  Activity,
  Layers,
  ChevronRight,
  Package
} from 'lucide-react';
import { format } from 'date-fns';

export default function HubsManagementPage() {
  const [hubs, setHubs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const supabase = createClientComponentClient();

  useEffect(() => {
    fetchHubs();
  }, []);

  async function fetchHubs() {
    const { data } = await supabase
      .from('logistics_hubs')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setHubs(data);
    setLoading(false);
  }

  const filteredHubs = hubs.filter(h => 
    h.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    h.city.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-8 space-y-8 animate-in fade-in duration-700">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-headline font-black tracking-tight text-foreground">Logistics Hubs</h1>
          <p className="text-foreground/50 mt-1">Manage regional distribution nodes and sorting centers.</p>
        </div>
        <button className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-2xl font-bold hover:opacity-90 transition-all shadow-lg shadow-primary/20">
          <Plus size={20} />
          Deploy New Hub
        </button>
      </div>

      {/* Analytics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
         <StatCard icon={<Layers className="text-secondary" />} label="Total Nodes" value={hubs.length} color="bg-secondary/10" />
         <StatCard icon={<Navigation className="text-success" />} label="Regional Coverage" value="8 Regions" color="bg-success/10" />
         <StatCard icon={<Package className="text-accent" />} label="Daily Capacity" value="12.4k Items" color="bg-accent/10" />
         <StatCard icon={<Activity className="text-warning" />} label="Network Health" value="Optimal" color="bg-warning/10" />
      </div>

      <div className="glass-panel rounded-[32px] border border-foreground/5 overflow-hidden">
        <div className="p-6 border-b border-foreground/5 bg-foreground/[0.02] flex items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground/20" size={18} />
            <input 
              type="text" 
              placeholder="Search by hub name, city, or regional code..."
              className="w-full pl-12 pr-6 py-3 bg-foreground/[0.03] border border-foreground/5 rounded-xl focus:outline-none focus:border-primary/50 transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left border-b border-foreground/5 bg-foreground/[0.01]">
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-foreground/30">Hub Identity</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-foreground/30">Location Node</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-foreground/30">Fleet Capacity</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-foreground/30">Status</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-foreground/30 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-foreground/5">
              {filteredHubs.map(hub => (
                <tr key={hub.id} className="group hover:bg-foreground/[0.02] transition-all">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/10">
                        <MapPin size={24} />
                      </div>
                      <div>
                        <div className="font-bold text-foreground">{hub.name}</div>
                        <div className="text-[10px] font-black uppercase tracking-tighter text-foreground/20">ID: {hub.id.slice(0, 8)}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="text-sm font-medium text-foreground/60">{hub.city}</div>
                    <div className="text-[10px] text-foreground/30 mt-1">{hub.region || 'Addis Ababa'}</div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-24 bg-foreground/5 rounded-full overflow-hidden">
                        <div className="h-full bg-secondary rounded-full" style={{ width: '65%' }} />
                      </div>
                      <span className="text-[10px] font-black text-foreground/40">65% Load</span>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success/10 text-success text-[10px] font-black uppercase tracking-widest">
                      <div className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
                      Active
                    </span>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button className="p-2 rounded-lg hover:bg-foreground/5 text-foreground/40 hover:text-foreground transition-all">
                        <Edit3 size={18} />
                      </button>
                      <button className="p-2 rounded-lg hover:bg-red-500/10 text-foreground/40 hover:text-red-500 transition-all">
                        <Trash2 size={18} />
                      </button>
                      <button className="p-2 rounded-lg hover:bg-primary/10 text-foreground/40 hover:text-primary transition-all">
                        <ChevronRight size={18} />
                      </button>
                    </div>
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

function StatCard({ icon, label, value, color }: any) {
  return (
    <div className="glass-panel p-6 rounded-[28px] border border-foreground/5 bg-white/50 dark:bg-white/[0.02]">
      <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center mb-4`}>
        {icon}
      </div>
      <div className="text-sm font-medium text-foreground/40 uppercase tracking-widest text-[10px]">{label}</div>
      <div className="text-2xl font-headline font-black text-foreground mt-1">{value}</div>
    </div>
  );
}
