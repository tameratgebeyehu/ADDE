'use client';

import { useState, useEffect } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  Plus, 
  Search, 
  Trash2, 
  Zap, 
  Calendar, 
  Tag, 
  TrendingUp, 
  ChevronRight,
  Clock,
  Layout
} from 'lucide-react';
import { format } from 'date-fns';

export default function PromotionsPage() {
  const [promotions, setPromotions] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newPromo, setNewPromo] = useState({
    product_id: '',
    title: '',
    discount_percent: 20,
    ends_at: format(new Date().setDate(new Date().getDate() + 7), 'yyyy-MM-dd')
  });

  const supabase = createClientComponentClient();

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: store } = await supabase.from('stores').select('id').eq('owner_id', user.id).single();
    if (store) {
      const [promoData, prodData] = await Promise.all([
        supabase.from('promotions').select('*, product:product_id(title, images)').eq('store_id', store.id).order('created_at', { ascending: false }),
        supabase.from('products').select('id, title').eq('store_id', store.id).eq('is_active', true)
      ]);
      
      if (promoData.data) setPromotions(promoData.data);
      if (prodData.data) setProducts(prodData.data);
    }
    setLoading(false);
  }

  const handleCreatePromo = async () => {
    if (!newPromo.product_id || !newPromo.title) return;
    
    const { data: { user } } = await supabase.auth.getUser();
    const { data: store } = await supabase.from('stores').select('id').eq('owner_id', user!.id).single();

    const { error } = await supabase.from('promotions').insert({
      store_id: store!.id,
      product_id: newPromo.product_id,
      title: newPromo.title,
      discount_percent: parseInt(newPromo.discount_percent as any),
      ends_at: new Date(newPromo.ends_at).toISOString()
    });

    if (!error) {
      setIsModalOpen(false);
      fetchData();
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-10 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Zap size={14} className="text-secondary animate-pulse" />
            <span className="text-[10px] font-black tracking-[0.3em] uppercase text-secondary">Marketing Engine / Active</span>
          </div>
          <h1 className="text-4xl font-headline font-black text-white">Promotions Manager</h1>
        </div>

        <button 
          onClick={() => setIsModalOpen(true)}
          className="px-8 py-4 rounded-2xl bg-secondary text-white font-headline font-black text-xs uppercase tracking-widest hover:brightness-110 transition-all shadow-xl shadow-secondary/20 flex items-center gap-2"
        >
          <Plus size={18} />
          Create Flash Sale
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Active Promotions Feed */}
        <div className="lg:col-span-2 space-y-6">
           {loading ? (
             <div className="p-20 text-center opacity-20"><Zap size={40} className="mx-auto animate-spin" /></div>
           ) : promotions.length === 0 ? (
             <div className="glass-panel p-20 rounded-[40px] border border-white/5 bg-white/[0.01] text-center">
                <Layout size={40} className="mx-auto text-foreground/20 mb-4" />
                <h3 className="text-xl font-headline font-bold text-white mb-2">No active campaigns</h3>
                <p className="text-foreground/40 text-sm max-w-xs mx-auto">Create your first flash sale to appear on the ADDE global broadcast ticker.</p>
             </div>
           ) : (
             promotions.map((promo) => (
               <div key={promo.id} className="glass-panel p-6 rounded-[32px] border border-white/5 bg-gradient-to-br from-white/[0.03] to-transparent flex gap-6 items-center group">
                  <div className="w-24 h-24 rounded-2xl overflow-hidden border border-white/10 relative">
                     <img src={promo.product?.images?.[0]} className="w-full h-full object-cover" />
                     <div className="absolute top-2 left-2 bg-secondary text-white text-[8px] font-black px-1.5 py-0.5 rounded">-{promo.discount_percent}%</div>
                  </div>
                  <div className="flex-1">
                     <div className="flex items-center gap-2 mb-1">
                        <Tag size={12} className="text-secondary" />
                        <h3 className="font-headline font-bold text-white">{promo.title}</h3>
                     </div>
                     <p className="text-xs text-foreground/40 font-medium">Product: {promo.product?.title}</p>
                     <div className="flex items-center gap-4 mt-4">
                        <div className="flex items-center gap-1.5">
                           <Clock size={10} className="text-foreground/20" />
                           <span className="text-[10px] font-bold text-foreground/30 uppercase">Ends {format(new Date(promo.ends_at), 'MMM d, yyyy')}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                           <TrendingUp size={10} className="text-success" />
                           <span className="text-[10px] font-bold text-success uppercase">Active Broadcast</span>
                        </div>
                     </div>
                  </div>
                  <button className="p-3 rounded-2xl bg-white/5 text-foreground/20 hover:text-error hover:bg-error/10 transition-all">
                     <Trash2 size={18} />
                  </button>
               </div>
             ))
           )}
        </div>

        {/* Marketing Insights */}
        <div className="space-y-8">
           <div className="glass-panel p-8 rounded-[40px] border border-white/5 bg-secondary/5">
              <div className="flex items-center gap-3 mb-6">
                 <div className="p-3 rounded-2xl bg-secondary/10 text-secondary">
                    <TrendingUp size={20} />
                 </div>
                 <div>
                    <h3 className="text-sm font-headline font-black text-white uppercase tracking-widest">Promotion Impact</h3>
                    <p className="text-[10px] text-foreground/40 font-bold uppercase tracking-widest">Across ADDE Network</p>
                 </div>
              </div>
              <div className="space-y-6">
                 <ImpactStat label="Avg. View Boost" value="+142%" color="text-secondary" />
                 <ImpactStat label="Conversion Lift" value="2.8x" color="text-success" />
                 <ImpactStat label="Network Reach" value="Global" color="text-accent" />
              </div>
           </div>

           <div className="glass-panel p-8 rounded-[40px] border border-white/5 bg-white/[0.01]">
              <h3 className="text-[10px] font-black text-foreground/30 uppercase tracking-[0.3em] mb-6">Pro Marketing Tips</h3>
              <div className="space-y-4">
                 <Tip text="Flash sales > 25% are prioritized in the live ticker." />
                 <Tip text="Weekend campaigns see 40% higher engagement." />
                 <Tip text="Short bursts (48h) create higher urgency." />
              </div>
           </div>
        </div>
      </div>

      {/* Create Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={() => setIsModalOpen(false)} />
          <div className="relative glass-panel w-full max-w-xl rounded-[40px] border border-white/10 overflow-hidden animate-in zoom-in duration-300">
            <div className="p-10 space-y-8">
              <h2 className="text-3xl font-headline font-black text-white">Deploy Flash Sale</h2>
              
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-foreground/40 px-1">Select Product</label>
                  <select 
                    className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white outline-none focus:border-secondary"
                    value={newPromo.product_id}
                    onChange={e => setNewPromo({...newPromo, product_id: e.target.value})}
                  >
                    <option value="" className="bg-black">Choose a listing...</option>
                    {products.map(p => <option key={p.id} value={p.id} className="bg-black">{p.title}</option>)}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-foreground/40 px-1">Campaign Title</label>
                  <input 
                    type="text"
                    placeholder="e.g. Midnight Madness Sale"
                    className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white outline-none focus:border-secondary"
                    value={newPromo.title}
                    onChange={e => setNewPromo({...newPromo, title: e.target.value})}
                  />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-foreground/40 px-1">Discount %</label>
                    <input 
                      type="number"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white outline-none focus:border-secondary"
                      value={newPromo.discount_percent}
                      onChange={e => setNewPromo({...newPromo, discount_percent: parseInt(e.target.value)})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-foreground/40 px-1">End Date</label>
                    <input 
                      type="date"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white outline-none focus:border-secondary"
                      value={newPromo.ends_at}
                      onChange={e => setNewPromo({...newPromo, ends_at: e.target.value})}
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-4 rounded-2xl bg-white/5 text-foreground/40 font-bold hover:bg-white/10"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleCreatePromo}
                  className="flex-1 py-4 rounded-2xl bg-secondary text-white font-headline font-black text-xs uppercase tracking-widest hover:brightness-110 shadow-xl shadow-secondary/20"
                >
                  Launch Campaign
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ImpactStat({ label, value, color }: any) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-xs font-bold text-foreground/30">{label}</span>
      <span className={`text-xl font-headline font-black ${color}`}>{value}</span>
    </div>
  );
}

function Tip({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-1 w-1 h-1 rounded-full bg-accent" />
      <p className="text-xs text-foreground/60 leading-relaxed font-medium">{text}</p>
    </div>
  );
}
