'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Database, Profile, Store } from '@adde/supabase';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { 
  LayoutDashboard, 
  ShoppingBag, 
  Users, 
  ShieldCheck, 
  MessageSquare, 
  Settings, 
  LogOut,
  TrendingUp,
  Package,
  AlertCircle,
  Activity,
  Truck,
  History,
  Terminal,
  Bot,
  CreditCard,
  Palette
} from 'lucide-react';
import NotificationDropdown from '@/components/dashboard/NotificationDropdown';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [store, setStore] = useState<Store | null>(null);
  const [loading, setLoading] = useState(true);
  
  const supabase = createClientComponentClient<Database>();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    async function loadData() {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        router.push('/login');
        return;
      }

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

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-secondary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex text-foreground font-body">
      {/* Sidebar - Premium Glass */}
      <aside className="w-72 border-r border-white/5 flex flex-col bg-surface-container/30 backdrop-blur-3xl">
        <div className="p-8">
          <Link href="/dashboard" className="flex items-center gap-4 group">
            <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center border border-white/10 shadow-lg group-hover:scale-105 transition-transform">
              <span className="text-2xl text-accent font-headline font-black">አ</span>
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-headline font-black tracking-tighter">ADDE</span>
              <span className="text-[10px] font-black tracking-[0.2em] text-accent uppercase opacity-60">Engine</span>
            </div>
          </Link>
        </div>

        <nav className="flex-1 px-6 space-y-2 mt-6">
          <div className="text-[10px] font-black tracking-widest text-foreground/20 uppercase mb-4 px-4">Menu</div>
          <NavItem href="/dashboard" icon={<LayoutDashboard size={18} />} label="Overview" active={pathname === '/dashboard'} />
          
          {profile?.role === 'seller' && (
            <>
              <NavItem href="/dashboard/products" icon={<Package size={18} />} label="Products" active={pathname === '/dashboard/products'} />
              <NavItem href="/dashboard/orders" icon={<ShoppingBag size={18} />} label="Orders" active={pathname === '/dashboard/orders'} />
              <NavItem href="/dashboard/analytics" icon={<TrendingUp size={18} />} label="Insights" active={pathname === '/dashboard/analytics'} />
              <NavItem href="/dashboard/promotions" icon={<Tag size={18} />} label="Promotions" active={pathname === '/dashboard/promotions'} />
              <NavItem href="/dashboard/promotions/flash-sales" icon={<Zap size={18} />} label="Flash Sales" active={pathname === '/dashboard/promotions/flash-sales'} />
              
              <div className="mt-8 mb-4">
                <div className="text-[10px] font-black tracking-widest text-foreground/20 uppercase px-4">Premium</div>
                <Link 
                  href="/dashboard/pro" 
                  className={`
                    mt-4 flex items-center gap-3 w-full p-4 rounded-2xl border border-accent/20 transition-all group overflow-hidden relative
                    ${pathname === '/dashboard/pro' ? 'bg-accent text-white' : 'bg-accent/5 text-accent hover:bg-accent/10'}
                  `}
                >
                  <TrendingUp size={18} className={pathname === '/dashboard/pro' ? '' : 'group-hover:scale-110 transition-transform'} />
                  <span className="font-black text-sm uppercase tracking-tight">ADDE Pro</span>
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                </Link>
              </div>
            </>
          )}

          {profile?.role === 'admin' && (
            <>
              <div className="text-[10px] font-black tracking-widest text-foreground/20 uppercase mt-8 mb-4 px-4">System Control</div>
              <NavItem href="/dashboard/command-center" icon={<Terminal size={18} />} label="Command Center" active={pathname === '/dashboard/command-center'} />
              <NavItem href="/dashboard/moderation" icon={<Users size={18} />} label="Moderation" active={pathname === '/dashboard/moderation'} />
              <NavItem href="/dashboard/verification" icon={<ShieldCheck size={18} />} label="Verification" active={pathname === '/dashboard/verification'} />
              <NavItem href="/dashboard/disputes" icon={<AlertCircle size={18} />} label="Disputes" active={pathname === '/dashboard/disputes'} />
              <NavItem href="/dashboard/transactions" icon={<CreditCard size={18} />} label="Transactions" active={pathname === '/dashboard/transactions'} />
              
              <div className="mt-8 mb-4 px-4">
                <div className="text-[10px] font-black tracking-widest text-foreground/20 uppercase mb-4">Logistics Command</div>
                <NavItem href="/dashboard/logistics/map" icon={<Activity size={18} />} label="Live Network Map" active={pathname === '/dashboard/logistics/map'} />
                <NavItem href="/dashboard/logistics/couriers" icon={<Truck size={18} />} label="Fleet Performance" active={pathname === '/dashboard/logistics/couriers'} />
                <NavItem href="/dashboard/logistics/hubs" icon={<Package size={18} />} label="Regional Hubs" active={pathname === '/dashboard/logistics/hubs'} />
              </div>

              <NavItem href="/dashboard/audit" icon={<History size={18} />} label="Audit Trail" active={pathname === '/dashboard/audit'} />
              <NavItem href="/dashboard/admin/automation" icon={<Bot size={18} />} label="Automation Engine" active={pathname === '/dashboard/admin/automation'} />
            </>
          )}
          
          <div className="text-[10px] font-black tracking-widest text-foreground/20 uppercase mt-8 mb-4 px-4">Support</div>
          <NavItem href="/dashboard/messages" icon={<MessageSquare size={18} />} label="Messages" active={pathname === '/dashboard/messages'} />
          <NavItem href="/dashboard/settings" icon={<Settings size={18} />} label="Settings" active={pathname === '/dashboard/settings'} />
          <NavItem href="/dashboard/settings/store" icon={<Palette size={18} />} label="Store Identity" active={pathname === '/dashboard/settings/store'} />
        </nav>

        <div className="p-6 mt-auto">
          <button 
            onClick={handleSignOut}
            className="flex items-center gap-3 w-full p-4 text-foreground/40 hover:text-error hover:bg-error/5 rounded-2xl transition-all font-bold text-sm"
          >
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header - Premium Navigation */}
        <header className="h-20 border-b border-white/5 flex items-center justify-between px-10 bg-surface-container/20 backdrop-blur-xl">
          <div>
            <h2 className="text-xl font-headline font-black tracking-tight uppercase">
              {profile?.role === 'admin' ? 'Central Intelligence' : store?.name || 'Seller Hub'}
            </h2>
          </div>
          
          <div className="flex items-center gap-6">
            <NotificationDropdown />
            
            <div className="h-8 w-px bg-white/5" />
            
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm font-black tracking-tight leading-none mb-1">{profile?.display_name}</p>
                <p className="text-[10px] font-bold text-accent uppercase tracking-widest">{profile?.role}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-surface-high border border-white/10 flex items-center justify-center font-headline font-black text-primary overflow-hidden">
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} className="w-full h-full object-cover" alt="" />
                ) : (
                  profile?.display_name?.[0] || 'U'
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Area */}
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}

function NavItem({ href, icon, label, active = false }: { href: string; icon: React.ReactNode; label: string; active?: boolean }) {
  return (
    <Link href={href} className={`
      flex items-center gap-4 w-full p-4 rounded-2xl transition-all font-bold text-sm
      ${active ? 'bg-primary text-white shadow-xl shadow-primary/20 scale-[1.02]' : 'text-foreground/40 hover:text-white hover:bg-white/5'}
    `}>
      <span className={active ? 'text-accent' : ''}>{icon}</span>
      <span>{label}</span>
    </Link>
  );
}
