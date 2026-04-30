'use client';

import { useState, useEffect } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  Zap, 
  Timer, 
  Tag, 
  TrendingDown, 
  Plus, 
  Trash2, 
  AlertCircle,
  CheckCircle2,
  Package,
  Eye,
  Rocket
} from 'lucide-react';

export default function FlashSalesPage() {
  const [loading, setLoading] = useState(true);
  const [sales, setSales] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  
  const [newSale, setNewSale] = useState({
    product_id: '',
    discount_price: 0,
    start_time: '',
    end_time: '',
    stock_limit: 10
  });

  const supabase = createClientComponentClient();

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Fetch products for selection
    const { data: storeData } = await supabase.from('stores').select('id').eq('owner_id', user.id).single();
    if (storeData) {
       const { data: prodData } = await supabase.from('products').select('id, title, price').eq('store_id', storeData.id);
       if (prodData) setProducts(prodData);
       
       // Fetch existing flash sales
       const { data: saleData } = await supabase
         .from('flash_sales')
         .select('*, products(title, price, images)')
         .eq('products.store_id', storeData.id)
         .order('start_time', { ascending: false });
       
       if (saleData) setSales(saleData.filter(s => s.products !== null));
    }
    setLoading(false);
  }

  const handleCreate = async () => {
    const { error } = await supabase.from('flash_sales').insert({
      ...newSale,
      status: 'upcoming'
    });

    if (!error) {
      setIsAdding(false);
      fetchData();
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-10 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
          <div className="flex items-center gap-2 mb-2 text-primary">
            <Zap size={14} className="fill-current animate-pulse" />
            <span className="text-[10px] font-black tracking-[0.3em] uppercase">High-Impact Growth / Pro</span>
          </div>
          <h1 className="text-4xl font-headline font-black text-white">Flash Sale Manager</h1>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="px-8 py-4 rounded-2xl bg-white text-black font-headline font-black text-xs uppercase tracking-widest hover:bg-primary hover:text-white transition-all shadow-xl shadow-white/5 flex items-center gap-2"
        >
          <Plus size={18} />
          Launch Campaign
        </button>
      </div>

      {/* active campaigns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
         {sales.map((sale) => (
           <FlashSaleCard key={sale.id} sale={sale} />
         ))}
         
         {sales.length === 0 && !loading && (
           <div className="lg:col-span-3 py-20 text-center glass-panel rounded-[40px] border border-white/5 bg-white/[0.01]">
              <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-6 text-foreground/20">
                 <Timer size={40} />
              </div>
              <h3 className="text-xl font-headline font-bold text-white mb-2">No Active Flash Sales</h3>
              <p className="text-foreground/40 max-w-xs mx-auto text-sm">Boost your sales by launching time-limited high-discount campaigns.</p>
           </div>
         )}
      </div>

      {/* Creation Modal */}
      {isAdding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
           <div className="absolute inset-0 bg-black/80 backdrop-blur-3xl" onClick={() => setIsAdding(false)} />
           <div className="relative w-full max-w-2xl glass-panel p-10 rounded-[48px] border border-white/10 bg-background shadow-2xl animate-in zoom-in duration-300">
              <h2 className="text-3xl font-headline font-black text-white mb-8">Launch Flash Campaign</h2>
              
              <div className="space-y-8">
                 <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-foreground/40 px-1">Select Product</label>
                    <select 
                      className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white outline-none focus:border-primary appearance-none cursor-pointer"
                      value={newSale.product_id}
                      onChange={e => setNewSale({...newSale, product_id: e.target.value})}
                    >
                      <option value="">Select a product...</option>
                      {products.map(p => <option key={p.id} value={p.id} className="bg-background text-white">{p.title} (ETB {p.price})</option>)}
                    </select>
                 </div>

                 <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                       <label className="text-[10px] font-black uppercase tracking-widest text-foreground/40 px-1">Flash Price (ETB)</label>
                       <input 
                         type="number"
                         className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white outline-none focus:border-primary"
                         value={newSale.discount_price}
                         onChange={e => setNewSale({...newSale, discount_price: parseFloat(e.target.value)})}
                       />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-black uppercase tracking-widest text-foreground/40 px-1">Stock Limit</label>
                       <input 
                         type="number"
                         className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white outline-none focus:border-primary"
                         value={newSale.stock_limit}
                         onChange={e => setNewSale({...newSale, stock_limit: parseInt(e.target.value)})}
                       />
                    </div>
                 </div>

                 <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                       <label className="text-[10px] font-black uppercase tracking-widest text-foreground/40 px-1">Start Time</label>
                       <input 
                         type="datetime-local"
                         className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white outline-none focus:border-primary"
                         value={newSale.start_time}
                         onChange={e => setNewSale({...newSale, start_time: e.target.value})}
                       />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-black uppercase tracking-widest text-foreground/40 px-1">End Time</label>
                       <input 
                         type="datetime-local"
                         className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white outline-none focus:border-primary"
                         value={newSale.end_time}
                         onChange={e => setNewSale({...newSale, end_time: e.target.value})}
                       />
                    </div>
                 </div>

                 <div className="flex gap-4 pt-6">
                    <button 
                      onClick={() => setIsAdding(false)}
                      className="flex-1 py-4 rounded-2xl bg-white/5 text-[10px] font-black uppercase tracking-widest text-foreground/40 hover:bg-white/10 transition-all"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={handleCreate}
                      className="flex-1 py-4 rounded-2xl bg-primary text-white font-headline font-black text-[10px] uppercase tracking-widest hover:brightness-110 transition-all shadow-xl shadow-primary/20 flex items-center justify-center gap-2"
                    >
                      <Rocket size={16} />
                      Ignite Flash Sale
                    </button>
                 </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}

function FlashSaleCard({ sale }: { sale: any }) {
  return (
    <div className="glass-panel p-8 rounded-[40px] border border-white/5 bg-white/[0.01] group hover:bg-white/[0.03] transition-all overflow-hidden relative">
       {/* Background Glow */}
       <div className="absolute -top-20 -right-20 w-40 h-40 bg-primary/10 blur-[80px] rounded-full group-hover:scale-150 transition-transform duration-700" />
       
       <div className="flex justify-between items-start mb-6">
          <div className={`px-4 py-1.5 rounded-full text-[8px] font-black uppercase tracking-[0.2em] flex items-center gap-2 ${
            sale.status === 'active' ? 'bg-success/10 text-success' : 'bg-secondary/10 text-secondary'
          }`}>
             <div className={`w-1.5 h-1.5 rounded-full ${sale.status === 'active' ? 'bg-success animate-pulse' : 'bg-secondary'}`} />
             {sale.status}
          </div>
          <button className="p-2 rounded-xl bg-white/5 text-foreground/20 hover:text-error hover:bg-error/10 transition-all">
             <Trash2 size={16} />
          </button>
       </div>

       <div className="flex items-center gap-4 mb-8">
          <div className="w-16 h-16 rounded-2xl overflow-hidden border border-white/5">
             <img src={sale.products?.images?.[0]} className="w-full h-full object-cover" />
          </div>
          <div className="flex-1 overflow-hidden">
             <h4 className="text-sm font-bold text-white truncate">{sale.products?.title}</h4>
             <div className="flex items-center gap-2 mt-1">
                <span className="text-xs font-black text-primary">ETB {sale.discount_price}</span>
                <span className="text-[10px] font-medium text-foreground/20 line-through">ETB {sale.products?.price}</span>
             </div>
          </div>
       </div>

       <div className="space-y-6">
          <div className="flex justify-between items-center text-[10px]">
             <span className="font-black text-foreground/30 uppercase tracking-widest">Progress</span>
             <span className="font-bold text-white">4 / {sale.stock_limit} Sold</span>
          </div>
          <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
             <div className="h-full bg-primary rounded-full" style={{ width: '40%' }} />
          </div>
       </div>

       <div className="mt-8 pt-8 border-t border-white/5 flex justify-between items-center">
          <div className="flex items-center gap-2 text-foreground/40">
             <Clock size={12} />
             <span className="text-[9px] font-bold uppercase">Ends: {new Date(sale.end_time).toLocaleDateString()}</span>
          </div>
          <button className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-accent group-hover:gap-3 transition-all">
             Stats <ChevronRight size={14} />
          </button>
       </div>
    </div>
  );
}
