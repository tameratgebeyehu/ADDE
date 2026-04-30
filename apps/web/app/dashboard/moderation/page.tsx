'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Database, Profile } from '@adde/supabase';
import { 
  Users, 
  UserMinus, 
  UserCheck, 
  ShieldAlert, 
  Search,
  Filter,
  MoreVertical,
  Flag
} from 'lucide-react';

export default function ModerationPage() {
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  const supabase = createClientComponentClient<Database>();

  useEffect(() => {
    async function loadUsers() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data: profileData } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single();

      if (profileData?.role !== 'admin') {
        setLoading(false);
        return;
      }

      const { data: usersData } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (usersData) setUsers(usersData);
      setLoading(false);
    }

    loadUsers();
  }, []);

  const filteredUsers = users.filter(user => 
    user.display_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.phone?.includes(searchQuery)
  );

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-headline font-extrabold mb-2">User Moderation</h1>
          <p className="text-foreground/60">Monitor user behavior and manage account statuses.</p>
        </div>
        <div className="flex gap-4">
          <StatBox label="Total Users" value={users.length} icon={<Users size={16} />} />
          <StatBox label="Reported" value="3" icon={<Flag size={16} />} color="text-error" />
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground/40" size={20} />
          <input 
            type="text" 
            placeholder="Search by name or phone..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-surface-container/50 border border-white/10 rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:border-secondary transition-colors"
          />
        </div>
        <button className="bg-surface-container px-4 py-2 rounded-xl border border-white/10 flex items-center gap-2 hover:bg-white/5 transition-colors">
          <Filter size={18} />
          <span className="text-sm font-medium">All Roles</span>
        </button>
      </div>

      {/* Users Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-white/5 text-xs font-bold uppercase tracking-widest text-foreground/40">
              <th className="px-6 py-4">User</th>
              <th className="px-6 py-4">Role</th>
              <th className="px-6 py-4">Trust Score</th>
              <th className="px-6 py-4">Joined</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center">
                  <div className="inline-block w-6 h-6 border-2 border-secondary border-t-transparent rounded-full animate-spin"></div>
                </td>
              </tr>
            ) : filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-foreground/40 italic">
                  No users found matching your search.
                </td>
              </tr>
            ) : (
              filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-white/5 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-surface-high flex items-center justify-center border border-white/5 text-xs font-bold">
                        {user.display_name?.[0] || '?'}
                      </div>
                      <div>
                        <p className="font-bold">{user.display_name || 'Unnamed User'}</p>
                        <p className="text-xs text-foreground/40">{user.phone}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 capitalize">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      user.role === 'admin' ? 'bg-primary/20 text-accent' :
                      user.role === 'seller' ? 'bg-secondary/20 text-success' : 'bg-white/5 text-foreground/40'
                    }`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden flex-1 max-w-[60px]">
                        <div 
                          style={{ width: `${Math.min(100, user.trust_score)}%` }} 
                          className={`h-full ${user.trust_score > 70 ? 'bg-success' : user.trust_score > 30 ? 'bg-warning' : 'bg-error'}`}
                        ></div>
                      </div>
                      <span className="font-bold">{user.trust_score}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-foreground/40">
                    {new Date(user.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button className="p-2 hover:bg-white/10 rounded-lg text-foreground/40 hover:text-warning transition-all" title="View Reports">
                        <ShieldAlert size={16} />
                      </button>
                      <button className="p-2 hover:bg-white/10 rounded-lg text-foreground/40 hover:text-error transition-all" title="Suspend Account">
                        <UserMinus size={16} />
                      </button>
                      <button className="p-2 hover:bg-white/10 rounded-lg text-foreground/40 hover:text-white transition-all">
                        <MoreVertical size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatBox({ label, value, icon, color = "text-foreground/40" }: { label: string; value: string | number; icon: React.ReactNode; color?: string }) {
  return (
    <div className="glass-panel px-6 py-3 rounded-xl border border-white/10 flex items-center gap-4">
      <div className={`p-2 bg-white/5 rounded-lg ${color}`}>{icon}</div>
      <div>
        <p className="text-[10px] font-bold uppercase tracking-widest text-foreground/40 mb-1">{label}</p>
        <p className="text-xl font-headline font-extrabold">{value}</p>
      </div>
    </div>
  );
}
