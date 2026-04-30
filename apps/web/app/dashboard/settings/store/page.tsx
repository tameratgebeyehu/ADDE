'use client';

import { useState, useEffect } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  Palette, 
  Image as ImageIcon, 
  Globe, 
  Instagram, 
  Twitter, 
  Facebook,
  Save,
  Zap,
  Layout,
  Type,
  ExternalLink
} from 'lucide-react';

export default function StoreSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [store, setStore] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    theme_color: '#00E5FF',
    banner_url: '',
    social_links: {
      instagram: '',
      twitter: '',
      facebook: ''
    }
  });

  const supabase = createClientComponentClient();

  useEffect(() => {
    fetchStore();
  }, []);

  async function fetchStore() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from('stores')
      .select('*')
      .eq('owner_id', user.id)
      .single();

    if (data) {
      setStore(data);
      setFormData({
        name: data.name,
        bio: data.bio || '',
        theme_color: data.theme_color || '#00E5FF',
        banner_url: data.banner_url || '',
        social_links: data.social_links || { instagram: '', twitter: '', facebook: '' }
      });
    }
    setLoading(false);
  }

  const handleSave = async () => {
    setSaving(true);
    const { error } = await supabase
      .from('stores')
      .update({
        name: formData.name,
        bio: formData.bio,
        theme_color: formData.theme_color,
        banner_url: formData.banner_url,
        social_links: formData.social_links
      })
      .eq('id', store.id);

    setSaving(false);
    if (!error) {
      alert('Store identity updated successfully!');
    }
  };

  if (loading) return <div className="p-20 text-center opacity-20"><Zap size={40} className="mx-auto animate-spin" /></div>;

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-10 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
          <div className="flex items-center gap-2 mb-2 text-accent">
            <Palette size={14} />
            <span className="text-[10px] font-black tracking-[0.3em] uppercase">Brand Identity / Pro Only</span>
          </div>
          <h1 className="text-4xl font-headline font-black text-white">Storefront Studio</h1>
        </div>
        <button 
          onClick={handleSave}
          disabled={saving}
          className="px-8 py-4 rounded-2xl bg-primary text-white font-headline font-black text-xs uppercase tracking-widest hover:brightness-110 transition-all shadow-xl shadow-primary/20 flex items-center gap-2"
        >
          {saving ? <Zap size={18} className="animate-spin" /> : <Save size={18} />}
          Save Changes
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-8">
          {/* Real-time Preview */}
          <div className="glass-panel rounded-[40px] border border-white/5 bg-white/[0.01] overflow-hidden">
             <div className="h-48 relative">
                <img 
                  src={formData.banner_url || "https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=1000&auto=format&fit=crop"} 
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                <div className="absolute -bottom-6 left-10 w-24 h-24 rounded-3xl border-4 border-background bg-surface-high overflow-hidden shadow-2xl">
                   <img src={store.avatar_url || "https://images.unsplash.com/photo-1633332755192-727a05c4013d?q=80&w=200&auto=format&fit=crop"} className="w-full h-full object-cover" />
                </div>
             </div>
             <div className="pt-10 pb-8 px-10">
                <h2 className="text-2xl font-headline font-black text-white">{formData.name}</h2>
                <div className="flex items-center gap-2 mt-1">
                   <div className="w-2 h-2 rounded-full bg-success" />
                   <span className="text-[10px] font-black text-success uppercase tracking-widest">Verified Store</span>
                </div>
                <p className="text-sm text-foreground/40 mt-4 max-w-md line-clamp-2">{formData.bio || "No bio set yet. Tell your customers about your store..."}</p>
                <div className="flex gap-4 mt-6">
                   <div className="h-10 px-6 rounded-xl flex items-center justify-center font-black text-[10px] uppercase tracking-widest border border-white/10 text-white/40">Shop All</div>
                   <div 
                    className="h-10 px-6 rounded-xl flex items-center justify-center font-black text-[10px] uppercase tracking-widest text-black"
                    style={{ backgroundColor: formData.theme_color }}
                   >
                     Follow Store
                   </div>
                </div>
             </div>
          </div>

          {/* Form Content */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
             <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-foreground/40 px-1">Theme Color</label>
                <div className="flex gap-3">
                   <input 
                    type="color" 
                    className="w-12 h-12 rounded-xl bg-transparent border-none cursor-pointer"
                    value={formData.theme_color}
                    onChange={e => setFormData({...formData, theme_color: e.target.value})}
                   />
                   <input 
                    type="text"
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 text-white font-mono text-sm uppercase"
                    value={formData.theme_color}
                    onChange={e => setFormData({...formData, theme_color: e.target.value})}
                   />
                </div>
             </div>

             <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-foreground/40 px-1">Banner URL</label>
                <input 
                  type="text"
                  placeholder="https://..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white outline-none focus:border-primary"
                  value={formData.banner_url}
                  onChange={e => setFormData({...formData, banner_url: e.target.value})}
                />
             </div>
          </div>

          <div className="space-y-2">
             <label className="text-[10px] font-black uppercase tracking-widest text-foreground/40 px-1">Store Biography</label>
             <textarea 
               rows={4}
               placeholder="Describe your store's mission and what makes your products unique..."
               className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white outline-none focus:border-primary resize-none"
               value={formData.bio}
               onChange={e => setFormData({...formData, bio: e.target.value})}
             />
          </div>
        </div>

        <div className="space-y-8">
           {/* Social Connections */}
           <div className="glass-panel p-8 rounded-[40px] border border-white/5 bg-white/[0.01]">
              <h3 className="text-[10px] font-black text-foreground/30 uppercase tracking-[0.3em] mb-8">Social Connect</h3>
              <div className="space-y-6">
                 <SocialInput 
                  icon={<Instagram size={18} />} 
                  label="Instagram" 
                  value={formData.social_links.instagram}
                  onChange={(val: string) => setFormData({...formData, social_links: {...formData.social_links, instagram: val}})}
                 />
                 <SocialInput 
                  icon={<Twitter size={18} />} 
                  label="Twitter / X" 
                  value={formData.social_links.twitter}
                  onChange={(val: string) => setFormData({...formData, social_links: {...formData.social_links, twitter: val}})}
                 />
                 <SocialInput 
                  icon={<Facebook size={18} />} 
                  label="Facebook" 
                  value={formData.social_links.facebook}
                  onChange={(val: string) => setFormData({...formData, social_links: {...formData.social_links, facebook: val}})}
                 />
              </div>
           </div>

           {/* Brand Guidelines */}
           <div className="glass-panel p-8 rounded-[40px] border border-white/5 bg-primary/5">
              <h3 className="text-[10px] font-black text-primary uppercase tracking-[0.3em] mb-4">Pro Branding</h3>
              <p className="text-xs text-foreground/60 leading-relaxed font-medium">
                Custom storefronts receive up to 30% higher trust ratings from buyers. Ensure your banner is high resolution (1920x480 recommended).
              </p>
           </div>
        </div>
      </div>
    </div>
  );
}

function SocialInput({ icon, label, value, onChange }: any) {
  return (
    <div className="space-y-2">
       <div className="flex items-center gap-2 text-foreground/30">
          {icon}
          <span className="text-[10px] font-black uppercase tracking-widest">{label}</span>
       </div>
       <input 
        type="text"
        placeholder="@username"
        className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white outline-none focus:border-primary text-sm"
        value={value}
        onChange={e => onChange(e.target.value)}
       />
    </div>
  );
}
