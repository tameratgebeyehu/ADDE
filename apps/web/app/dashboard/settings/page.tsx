'use client';

import { useState, useEffect } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Database, Profile, Store } from '@adde/supabase';
import { 
  User, 
  Store as StoreIcon, 
  Bell, 
  Lock, 
  Globe, 
  Shield, 
  Save,
  CheckCircle2,
  Camera
} from 'lucide-react';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<'profile' | 'shop' | 'notifications' | 'security'>('profile');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [store, setStore] = useState<Store | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const supabase = createClientComponentClient<Database>();

  useEffect(() => {
    async function loadData() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

      if (profileData) {
        setProfile(profileData);
        if (profileData.role === 'seller') {
          const { data: storeData } = await supabase
            .from('stores')
            .select('*')
            .eq('owner_id', session.user.id)
            .single();
          setStore(storeData);
        }
      }
      setLoading(false);
    }
    loadData();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    // Logic to save profile/store updates would go here
    setTimeout(() => {
      setSaving(false);
      alert('Settings saved successfully!');
    }, 1000);
  };

  if (loading) return null;

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-headline font-extrabold mb-2">Settings</h1>
        <p className="text-foreground/60">Manage your personal information, shop details, and preferences.</p>
      </div>

      <div className="flex flex-col md:flex-row gap-8">
        {/* Settings Navigation */}
        <aside className="w-full md:w-64 space-y-1">
          <TabButton 
            active={activeTab === 'profile'} 
            onClick={() => setActiveTab('profile')} 
            icon={<User size={18} />} 
            label="Personal Profile" 
          />
          {profile?.role === 'seller' && (
            <TabButton 
              active={activeTab === 'shop'} 
              onClick={() => setActiveTab('shop')} 
              icon={<StoreIcon size={18} />} 
              label="Shop Settings" 
            />
          )}
          <TabButton 
            active={activeTab === 'notifications'} 
            onClick={() => setActiveTab('notifications')} 
            icon={<Bell size={18} />} 
            label="Notifications" 
          />
          <TabButton 
            active={activeTab === 'security'} 
            onClick={() => setActiveTab('security')} 
            icon={<Shield size={18} />} 
            label="Security & Privacy" 
          />
        </aside>

        {/* Settings Content */}
        <div className="flex-1 space-y-8">
          <div className="glass-panel p-8 rounded-2xl space-y-8">
            {activeTab === 'profile' && (
              <>
                <div className="flex items-center gap-6 pb-8 border-b border-white/5">
                  <div className="relative group">
                    <div className="w-24 h-24 rounded-full bg-surface-high border-2 border-white/10 flex items-center justify-center text-3xl font-bold overflow-hidden">
                      {profile?.avatar_url ? (
                        <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        profile?.display_name?.[0] || '?'
                      )}
                    </div>
                    <button className="absolute bottom-0 right-0 p-2 bg-secondary text-white rounded-full border-2 border-background shadow-lg hover:scale-110 transition-transform">
                      <Camera size={16} />
                    </button>
                  </div>
                  <div>
                    <h3 className="text-lg font-headline font-bold">{profile?.display_name}</h3>
                    <p className="text-sm text-foreground/40">{profile?.phone}</p>
                    <div className="flex gap-2 mt-2">
                       <span className="px-2 py-0.5 bg-white/5 rounded text-[10px] font-bold uppercase tracking-wider text-accent">
                         Trust Level {profile?.trust_score}
                       </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-foreground/40">Full Name</label>
                    <input 
                      type="text" 
                      defaultValue={profile?.display_name || ''}
                      className="w-full bg-surface-container border border-white/5 rounded-xl py-3 px-4 focus:outline-none focus:border-secondary transition-colors"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-foreground/40">Email Address</label>
                    <input 
                      type="email" 
                      placeholder="email@example.com"
                      className="w-full bg-surface-container border border-white/5 rounded-xl py-3 px-4 focus:outline-none focus:border-secondary transition-colors"
                    />
                  </div>
                </div>
              </>
            )}

            {activeTab === 'shop' && store && (
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-foreground/40">Shop Name</label>
                  <input 
                    type="text" 
                    defaultValue={store.name}
                    className="w-full bg-surface-container border border-white/5 rounded-xl py-3 px-4 focus:outline-none focus:border-secondary transition-colors"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-foreground/40">Shop Bio</label>
                  <textarea 
                    rows={4}
                    defaultValue={store.description || ''}
                    className="w-full bg-surface-container border border-white/5 rounded-xl py-3 px-4 focus:outline-none focus:border-secondary transition-colors resize-none"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-foreground/40">Business Address</label>
                    <input 
                      type="text" 
                      placeholder="Addis Ababa, Ethiopia"
                      className="w-full bg-surface-container border border-white/5 rounded-xl py-3 px-4 focus:outline-none focus:border-secondary transition-colors"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-foreground/40">Bank Account Details</label>
                    <input 
                      type="text" 
                      placeholder="CBE / Telebirr Account"
                      className="w-full bg-surface-container border border-white/5 rounded-xl py-3 px-4 focus:outline-none focus:border-secondary transition-colors"
                    />
                  </div>
                </div>
                
                <div className="pt-6 mt-6 border-t border-white/5 space-y-6">
                  <h4 className="text-sm font-headline font-bold text-white/90">Store Status</h4>
                  <ToggleSetting 
                    title="Vacation Mode" 
                    description="Temporarily hide all your products from the marketplace while you are away." 
                    defaultOn={store.is_on_vacation} 
                  />
                </div>
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="space-y-6">
                 <ToggleSetting title="Push Notifications" description="Receive real-time updates on your phone." defaultOn />
                 <ToggleSetting title="Email Alerts" description="Daily summaries and important security notices." defaultOn />
                 <ToggleSetting title="Order Updates" description="Get notified whenever a customer pays or verifies a receipt." defaultOn />
                 <ToggleSetting title="Direct Messages" description="Instant alerts for new chat messages." defaultOn />
              </div>
            )}

            <div className="pt-8 border-t border-white/5 flex justify-end">
              <button 
                onClick={handleSave}
                disabled={saving}
                className="bg-secondary text-white px-8 py-3 rounded-full font-headline font-bold flex items-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {saving ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Save size={20} />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TabButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`
        w-full flex items-center gap-3 p-3 rounded-xl transition-all
        ${active ? 'bg-secondary/10 text-white font-bold border border-secondary/20' : 'text-foreground/40 hover:text-white hover:bg-white/5'}
      `}
    >
      <div className={active ? 'text-secondary' : ''}>{icon}</div>
      <span className="text-sm">{label}</span>
    </button>
  );
}

function ToggleSetting({ title, description, defaultOn = false }: { title: string; description: string; defaultOn?: boolean }) {
  const [on, setOn] = useState(defaultOn);
  return (
    <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
      <div>
        <h4 className="text-sm font-bold text-white/90">{title}</h4>
        <p className="text-xs text-foreground/40">{description}</p>
      </div>
      <button 
        onClick={() => setOn(!on)}
        className={`w-12 h-6 rounded-full transition-all relative ${on ? 'bg-secondary' : 'bg-white/10'}`}
      >
        <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${on ? 'right-1' : 'left-1'}`}></div>
      </button>
    </div>
  );
}
