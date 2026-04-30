'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Database } from '@adde/supabase';
import { AlertTriangle, Info, ShieldAlert, X } from 'lucide-react';

type SystemContextType = {
  maintenanceMode: boolean;
  lockdownMode: boolean;
  activeBroadcasts: any[];
};

const SystemContext = createContext<SystemContextType>({
  maintenanceMode: false,
  lockdownMode: false,
  activeBroadcasts: []
});

export const useSystem = () => useContext(SystemContext);

export default function SystemProvider({ children }: { children: React.ReactNode }) {
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [lockdownMode, setLockdownMode] = useState(false);
  const [activeBroadcasts, setActiveBroadcasts] = useState<any[]>([]);
  const [closedBroadcasts, setClosedBroadcasts] = useState<string[]>([]);
  const supabase = createClientComponentClient<Database>();

  useEffect(() => {
    async function initSystem() {
      const [settingsRes, lockdownRes, broadcastRes] = await Promise.all([
        supabase.from('system_settings').select('*').eq('key', 'maintenance_mode').single(),
        supabase.from('system_settings').select('*').eq('key', 'emergency_lockdown').single(),
        supabase.from('broadcasts').select('*').eq('is_active', true).order('created_at', { ascending: false })
      ]);

      if (settingsRes.data) setMaintenanceMode(settingsRes.data.value.enabled);
      if (lockdownRes.data) setLockdownMode(lockdownRes.data.value.enabled);
      if (broadcastRes.data) setActiveBroadcasts(broadcastRes.data);
    }

    initSystem();

    const channel = supabase
      .channel('system-wide-notifications')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'system_settings' }, (payload: any) => {
        if (payload.new?.key === 'maintenance_mode') {
          setMaintenanceMode(payload.new.value.enabled);
        }
        if (payload.new?.key === 'emergency_lockdown') {
          setLockdownMode(payload.new.value.enabled);
          if (payload.new.value.enabled) {
            // Force sign out in case of strict lockdown
            supabase.auth.signOut();
          }
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'broadcasts' }, async () => {
        const { data } = await supabase.from('broadcasts').select('*').eq('is_active', true).order('created_at', { ascending: false });
        if (data) setActiveBroadcasts(data);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const visibleBroadcasts = activeBroadcasts.filter(b => !closedBroadcasts.includes(b.id));

  return (
    <SystemContext.Provider value={{ maintenanceMode, lockdownMode, activeBroadcasts }}>
      {/* Global Lockdown Overlay (Highest Priority) */}
      {lockdownMode && (
        <div className="fixed inset-0 z-[10000] bg-error/95 backdrop-blur-3xl flex flex-col items-center justify-center p-8 text-center animate-in fade-in zoom-in-95 duration-700">
          <div className="w-32 h-32 rounded-[2rem] bg-white/10 flex items-center justify-center border-4 border-white/20 mb-10 animate-bounce">
            <ShieldAlert size={64} className="text-white" />
          </div>
          <h1 className="text-6xl font-headline font-black text-white mb-6 tracking-tighter">PLATFORM LOCKDOWN</h1>
          <p className="text-2xl text-white/80 max-w-2xl mx-auto mb-16 leading-relaxed font-medium">
            The platform has been placed under a <span className="font-black underline underline-offset-8">Critical Security Lockdown</span> by ADDE Administrators. All active sessions have been terminated.
          </p>
          <div className="flex flex-col gap-6 items-center">
            <div className="px-8 py-4 rounded-2xl bg-white/10 border border-white/20 text-sm font-black uppercase tracking-[0.2em] text-white">
              Status: BREACH DEFENSE ACTIVE
            </div>
            <p className="text-white/40 text-sm font-bold italic">Reference ID: {new Date().getTime()}</p>
          </div>
        </div>
      )}

      {/* Global Maintenance Overlay */}
      {!lockdownMode && maintenanceMode && (
        <div className="fixed inset-0 z-[9999] bg-background/95 backdrop-blur-2xl flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-500">
          <div className="w-24 h-24 rounded-3xl bg-warning/10 flex items-center justify-center border border-warning/20 mb-8 animate-pulse">
            <AlertTriangle size={48} className="text-warning" />
          </div>
          <h1 className="text-4xl font-headline font-black text-white mb-4">Under Maintenance</h1>
          <p className="text-xl text-foreground/60 max-w-md mx-auto mb-12">
            The ADDE Engine is currently undergoing a scheduled upgrade to improve your trading experience. We'll be back shortly.
          </p>
          <div className="flex gap-4">
            <div className="px-4 py-2 rounded-full bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-widest text-foreground/40">
              System: OFFLINE
            </div>
            <div className="px-4 py-2 rounded-full bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-widest text-foreground/40">
              Uptime: 99.9%
            </div>
          </div>
        </div>
      )}

      {/* Global Broadcast Banners */}
      <div className="fixed top-0 left-0 right-0 z-[100] pointer-events-none flex flex-col gap-2 p-4 pt-24 md:pt-4 md:items-end">
        {visibleBroadcasts.map(broadcast => (
          <div 
            key={broadcast.id}
            className={`
              pointer-events-auto max-w-md w-full glass-panel p-4 rounded-2xl border flex gap-4 items-start animate-in slide-in-from-top duration-500
              ${broadcast.level === 'error' ? 'border-error/20 bg-error/10' : 
                broadcast.level === 'warning' ? 'border-warning/20 bg-warning/10' : 
                'border-accent/20 bg-accent/10'}
            `}
          >
            <div className={`p-2 rounded-xl bg-white/10`}>
              {broadcast.level === 'error' ? <ShieldAlert size={18} className="text-error" /> : 
               broadcast.level === 'warning' ? <AlertTriangle size={18} className="text-warning" /> : 
               <Info size={18} className="text-accent" />}
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-bold text-white mb-1">{broadcast.title}</h4>
              <p className="text-xs text-foreground/70 leading-relaxed">{broadcast.message}</p>
            </div>
            <button 
              onClick={() => setClosedBroadcasts(prev => [...prev, broadcast.id])}
              className="p-1 hover:bg-white/10 rounded-lg transition-colors text-foreground/40 hover:text-white"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>

      {children}
    </SystemContext.Provider>
  );
}
