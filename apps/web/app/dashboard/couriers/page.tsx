'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  Truck, 
  CheckCircle, 
  XCircle, 
  Shield, 
  Clock, 
  FileText, 
  MapPin, 
  User, 
  ExternalLink,
  ChevronRight,
  Filter,
  Search,
  Activity
} from 'lucide-react';
import { format } from 'date-fns';

export default function CourierManagementPage() {
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const [selectedApp, setSelectedApp] = useState<any>(null);
  const [hubs, setHubs] = useState<any[]>([]);
  const [updating, setUpdating] = useState(false);

  const supabase = createClientComponentClient();

  useEffect(() => {
    fetchData();
  }, [filter]);

  async function fetchData() {
    setLoading(true);
    const { data: apps } = await supabase
      .from('courier_profiles')
      .select('*, profiles:id(display_name, email, avatar_url)')
      .eq('status', filter)
      .order('created_at', { ascending: false });

    const { data: h } = await supabase.from('logistics_hubs').select('*');
    
    if (apps) setApplications(apps);
    if (h) setHubs(h);
    setLoading(false);
  }

  const handleUpdateStatus = async (id: string, status: string, hubId?: string) => {
    setUpdating(true);
    const { error } = await supabase
      .from('courier_profiles')
      .update({ status, assigned_hub_id: hubId })
      .eq('id', id);

    if (!error) {
      setSelectedApp(null);
      fetchData();
    }
    setUpdating(false);
  };

  return (
    <div className="p-8 max-w-[1600px] mx-auto space-y-10 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Shield size={16} className="text-secondary" />
            <span className="text-[10px] font-black tracking-[0.3em] uppercase text-secondary">Fleet Integrity / Operations</span>
          </div>
          <h1 className="text-4xl font-headline font-black text-white">Courier Onboarding</h1>
        </div>

        <div className="flex bg-white/5 p-1 rounded-2xl border border-white/10">
          {['pending', 'approved', 'rejected'].map((f) => (
            <button 
              key={f}
              onClick={() => setFilter(f)}
              className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${filter === f ? 'bg-secondary text-white shadow-lg shadow-secondary/20' : 'text-white/40 hover:text-white'}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Applications List */}
        <div className="lg:col-span-1 space-y-4 h-[800px] overflow-y-auto custom-scrollbar pr-2">
           {loading ? (
             <div className="flex justify-center p-20"><Activity className="animate-spin text-secondary" /></div>
           ) : applications.length > 0 ? (
             applications.map((app) => (
               <button 
                key={app.id} 
                onClick={() => setSelectedApp(app)}
                className={`w-full text-left glass-panel p-6 rounded-3xl border transition-all group ${selectedApp?.id === app.id ? 'border-secondary bg-secondary/5' : 'border-white/5 hover:bg-white/[0.02]'}`}
               >
                  <div className="flex items-center gap-4">
                     <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-white/40 group-hover:bg-secondary/10 group-hover:text-secondary transition-all">
                        <Truck size={24} />
                     </div>
                     <div className="flex-1">
                        <h3 className="font-headline font-bold text-white">{app.profiles?.display_name || 'Anonymous'}</h3>
                        <p className="text-[10px] text-white/20 font-black uppercase tracking-widest">{app.vehicle_type} / {format(new Date(app.created_at), 'MMM dd, HH:mm')}</p>
                     </div>
                     <ChevronRight size={18} className="text-white/10 group-hover:text-secondary" />
                  </div>
               </button>
             ))
           ) : (
             <div className="text-center py-20 opacity-20">
                <Shield size={48} className="mx-auto mb-4" />
                <p className="text-xs font-black uppercase tracking-widest">No applications found</p>
             </div>
           )}
        </div>

        {/* Detail Viewer */}
        <div className="lg:col-span-2">
           {selectedApp ? (
             <div className="glass-panel p-10 rounded-[40px] border border-white/10 bg-white/[0.01] sticky top-8 animate-in slide-in-from-right-4 duration-300">
                <div className="flex justify-between items-start mb-10">
                   <div className="flex items-center gap-6">
                      <div className="w-20 h-20 rounded-3xl bg-secondary/10 border border-secondary/20 flex items-center justify-center text-secondary">
                         <User size={40} />
                      </div>
                      <div>
                         <h2 className="text-3xl font-headline font-black text-white">{selectedApp.profiles?.display_name}</h2>
                         <p className="text-sm text-foreground/40 font-medium">{selectedApp.profiles?.email}</p>
                         <div className="flex items-center gap-2 mt-2">
                            <span className="px-3 py-1 rounded-full bg-secondary/20 text-secondary text-[10px] font-black uppercase tracking-widest">{selectedApp.status}</span>
                            <span className="text-[10px] text-white/20 font-bold uppercase tracking-widest px-2 border-l border-white/10">ID: {selectedApp.id.slice(0, 8)}</span>
                         </div>
                      </div>
                   </div>
                   
                   <div className="flex gap-3">
                      {selectedApp.status === 'pending' ? (
                        <>
                           <button 
                            onClick={() => handleUpdateStatus(selectedApp.id, 'approved')}
                            disabled={updating}
                            className="px-6 py-3 rounded-2xl bg-success text-white text-xs font-black uppercase tracking-widest hover:brightness-110 shadow-lg shadow-success/20 disabled:opacity-50"
                           >
                              Approve
                           </button>
                           <button 
                            onClick={() => handleUpdateStatus(selectedApp.id, 'rejected')}
                            disabled={updating}
                            className="px-6 py-3 rounded-2xl bg-error text-white text-xs font-black uppercase tracking-widest hover:brightness-110 shadow-lg shadow-error/20 disabled:opacity-50"
                           >
                              Reject
                           </button>
                        </>
                      ) : (
                        <button 
                          onClick={() => handleUpdateStatus(selectedApp.id, 'pending')}
                          disabled={updating}
                          className="px-6 py-3 rounded-2xl bg-white/5 text-white/40 text-xs font-black uppercase tracking-widest hover:bg-white/10"
                        >
                          Reset to Pending
                        </button>
                      )}
                   </div>
                </div>

                <div className="grid grid-cols-2 gap-10">
                   <div className="space-y-8">
                      <div className="space-y-4">
                         <h4 className="text-[10px] font-black uppercase tracking-widest text-white/40 flex items-center gap-2">
                            <FileText size={14} />
                            Document Credentials
                         </h4>
                         <div className="p-6 rounded-3xl bg-white/[0.03] border border-white/5 space-y-4">
                            <div className="flex justify-between items-center">
                               <span className="text-xs text-white/40">License Number</span>
                               <span className="text-xs font-bold text-white font-mono">{selectedApp.license_number}</span>
                            </div>
                            <div className="flex justify-between items-center">
                               <span className="text-xs text-white/40">Vehicle Type</span>
                               <span className="text-xs font-bold text-white uppercase">{selectedApp.vehicle_type}</span>
                            </div>
                         </div>
                      </div>

                      <div className="space-y-4">
                         <h4 className="text-[10px] font-black uppercase tracking-widest text-white/40 flex items-center gap-2">
                            <MapPin size={14} />
                            Regional Assignment
                         </h4>
                         <select 
                          className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-xs text-white outline-none focus:ring-2 focus:ring-secondary/20"
                          value={selectedApp.assigned_hub_id || ''}
                          onChange={(e) => handleUpdateStatus(selectedApp.id, selectedApp.status, e.target.value)}
                         >
                            <option value="">Unassigned (Floating)</option>
                            {hubs.map(h => (
                              <option key={h.id} value={h.id} className="bg-black">{h.name} - {h.city}</option>
                            ))}
                         </select>
                         <p className="text-[10px] text-white/20 font-medium px-2 italic">Assigning to a hub locks the courier's primary pickup node.</p>
                      </div>
                   </div>

                   <div className="space-y-4">
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-white/40 flex items-center gap-2">
                         <CheckCircle size={14} />
                         Verification Visuals
                      </h4>
                      <div className="grid grid-cols-1 gap-4">
                         <a href={selectedApp.id_card_url} target="_blank" className="relative group overflow-hidden rounded-3xl border border-white/10 bg-white/5 block aspect-video">
                            <img src={selectedApp.id_card_url} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-all" />
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                               <ExternalLink size={24} className="text-white" />
                            </div>
                            <span className="absolute bottom-4 left-4 text-[10px] font-black uppercase tracking-widest text-white bg-black/60 px-3 py-1 rounded-full backdrop-blur-md">ID Card</span>
                         </a>
                         <a href={selectedApp.license_image_url} target="_blank" className="relative group overflow-hidden rounded-3xl border border-white/10 bg-white/5 block aspect-video">
                            <img src={selectedApp.license_image_url} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-all" />
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                               <ExternalLink size={24} className="text-white" />
                            </div>
                            <span className="absolute bottom-4 left-4 text-[10px] font-black uppercase tracking-widest text-white bg-black/60 px-3 py-1 rounded-full backdrop-blur-md">Driving License</span>
                         </a>
                      </div>
                   </div>
                </div>
             </div>
           ) : (
             <div className="h-full flex flex-col items-center justify-center text-center p-20 opacity-20 border-2 border-dashed border-white/10 rounded-[40px]">
                <Clock size={64} className="mb-6" />
                <h3 className="text-2xl font-headline font-black text-white">Application Viewer</h3>
                <p className="text-sm font-medium max-w-xs mt-2">Select a courier application from the list to review credentials and verify documents.</p>
             </div>
           )}
        </div>
      </div>
    </div>
  );
}
