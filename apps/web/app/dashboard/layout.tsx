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
  Activity
} from 'lucide-react';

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
      {/* Sidebar */}
      <aside className="w-64 border-r border-white/10 flex flex-col bg-surface-container/50 backdrop-blur-xl">
        <div className="p-6">
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center border border-white/10">
              <span className="text-xl text-accent font-headline">አ</span>
            </div>
            <span className="text-xl font-headline font-bold tracking-tight">ADDE</span>
          </Link>
        </div>

        <nav className="flex-1 px-4 space-y-1 mt-4">
          <NavItem href="/dashboard" icon={<LayoutDashboard size={20} />} label="Overview" active={pathname === '/dashboard'} />
          {profile?.role === 'seller' && (
            <>
              <NavItem href="/dashboard/products" icon={<Package size={20} />} label="Products" active={pathname === '/dashboard/products'} />
              <NavItem href="/dashboard/orders" icon={<ShoppingBag size={20} />} label="Orders" active={pathname === '/dashboard/orders'} />
              <NavItem href="/dashboard/analytics" icon={<TrendingUp size={20} />} label="Analytics" active={pathname === '/dashboard/analytics'} />
            </>
          )}
          {profile?.role === 'admin' && (
            <>
              <NavItem href="/dashboard/moderation" icon={<Users size={20} />} label="User Moderation" active={pathname === '/dashboard/moderation'} />
              <NavItem href="/dashboard/verification" icon={<ShieldCheck size={20} />} label="Verification Queue" active={pathname === '/dashboard/verification'} />
              <NavItem href="/dashboard/disputes" icon={<AlertCircle size={20} />} label="Disputes" active={pathname === '/dashboard/disputes'} />
              <NavItem href="/dashboard/risk" icon={<Activity size={20} />} label="Risk Monitor" active={pathname === '/dashboard/risk'} />
            </>
          )}
          <NavItem href="/dashboard/messages" icon={<MessageSquare size={20} />} label="Messages" active={pathname === '/dashboard/messages'} />
          <NavItem href="/dashboard/settings" icon={<Settings size={20} />} label="Settings" active={pathname === '/dashboard/settings'} />
        </nav>

        <div className="p-4 mt-auto border-t border-white/10">
          <button 
            onClick={handleSignOut}
            className="flex items-center gap-3 w-full p-3 text-foreground/60 hover:text-error hover:bg-error/5 rounded-xl transition-all"
          >
            <LogOut size={20} />
            <span className="font-medium">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 border-b border-white/10 flex items-center justify-between px-8 bg-surface-container/20 backdrop-blur-md">
          <h2 className="text-lg font-headline font-semibold">
            {profile?.role === 'admin' ? 'Admin Dashboard' : store?.name || 'My Dashboard'}
          </h2>
          <div className="flex items-center gap-4">
            <div className="text-right mr-2">
              <p className="text-sm font-bold">{profile?.display_name}</p>
              <p className="text-xs text-foreground/40 capitalize">{profile?.role}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-surface-high border border-white/10 flex items-center justify-center">
              {profile?.display_name?.[0] || 'U'}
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
      flex items-center gap-3 w-full p-3 rounded-xl transition-all
      ${active ? 'bg-secondary text-white shadow-lg shadow-secondary/20' : 'text-foreground/60 hover:text-white hover:bg-white/5'}
    `}>
      {icon}
      <span className="font-medium">{label}</span>
    </Link>
  );
}
