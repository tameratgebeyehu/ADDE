'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  Package, 
  MapPin, 
  Clock, 
  TrendingUp, 
  CheckCircle2, 
  ChevronLeft,
  User,
  Store,
  CreditCard,
  Zap,
  Info,
  Settings,
  Eye,
  Edit3,
  BarChart4
} from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import SmartPricingTool from '@/components/dashboard/SmartPricingTool';

export default function ProductDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const supabase = createClientComponentClient();

  useEffect(() => {
    async function loadProduct() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: p } = await supabase.from('profiles').select('*').eq('id', user.id).single();
        setProfile(p);
      }

      const { data } = await supabase
        .from('products')
        .select(`
          *,
          category:category_id (name),
          store:store_id (*)
        `)
        .eq('id', id)
        .single();
      
      setProduct(data);
      setLoading(false);
    }

    loadProduct();
  }, [id]);

  const handleApplyPrice = async (newPrice: number) => {
    const { error } = await supabase
      .from('products')
      .update({ unit_price: newPrice })
      .eq('id', id);
    
    if (!error) {
      setProduct({ ...product, unit_price: newPrice });
      alert('Price optimized successfully!');
    }
  };

  if (loading) return <div className="p-20 text-center"><div className="w-10 h-10 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto" /></div>;
  if (!product) return <div className="p-20 text-center text-foreground/40">Product not found</div>;

  const isOwner = profile?.id === product.store?.owner_id;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-10 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="flex items-center gap-6">
          <Link href="/dashboard/products" className="p-3 rounded-2xl bg-white/5 hover:bg-white/10 text-foreground/40 hover:text-white transition-all">
            <ChevronLeft size={20} />
          </Link>
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Package size={14} className="text-accent" />
              <span className="text-[10px] font-black tracking-[0.3em] uppercase text-accent">Inventory Intelligence</span>
            </div>
            <h1 className="text-3xl font-headline font-black text-white">{product.title}</h1>
          </div>
        </div>
        <div className="flex gap-3">
           <button className="px-6 py-3 rounded-2xl bg-white/5 text-white font-bold text-sm hover:bg-white/10 transition-all flex items-center gap-2">
              <Edit3 size={16} />
              Edit Details
           </button>
           <button className="px-6 py-3 rounded-2xl bg-accent text-white font-bold text-sm hover:bg-accent/80 transition-all shadow-xl shadow-accent/20 flex items-center gap-2">
              <Zap size={16} />
              Boost Product
           </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Left Column: Product Insights */}
        <div className="lg:col-span-2 space-y-10">
          
          {/* Smart Pricing Tool (Pro Only) */}
          {isOwner && profile?.is_pro && (
            <SmartPricingTool productId={product.id} onApply={handleApplyPrice} />
          )}

          {/* Performance Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
             <div className="glass-panel p-6 rounded-[32px] border border-white/5 bg-white/[0.01]">
                <p className="text-[10px] font-black text-foreground/30 uppercase tracking-widest mb-1">Total Views</p>
                <div className="flex items-end gap-3">
                   <p className="text-3xl font-headline font-black text-white">2.4k</p>
                   <p className="text-xs font-bold text-success mb-1">+12%</p>
                </div>
             </div>
             <div className="glass-panel p-6 rounded-[32px] border border-white/5 bg-white/[0.01]">
                <p className="text-[10px] font-black text-foreground/30 uppercase tracking-widest mb-1">Stock Level</p>
                <div className="flex items-end gap-3">
                   <p className="text-3xl font-headline font-black text-white">{product.stock_quantity}</p>
                   <p className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md mb-1 ${product.stock_quantity < 10 ? 'bg-error/20 text-error' : 'bg-success/20 text-success'}`}>
                      {product.stock_quantity < 10 ? 'Low Stock' : 'Healthy'}
                   </p>
                </div>
             </div>
             <div className="glass-panel p-6 rounded-[32px] border border-white/5 bg-white/[0.01]">
                <p className="text-[10px] font-black text-foreground/30 uppercase tracking-widest mb-1">Conversion</p>
                <div className="flex items-end gap-3">
                   <p className="text-3xl font-headline font-black text-white">4.2%</p>
                   <p className="text-xs font-bold text-accent mb-1">Top 5%</p>
                </div>
             </div>
          </div>

          {/* Product Details Card */}
          <div className="glass-panel p-8 rounded-[40px] border border-white/5 bg-white/[0.01]">
             <div className="flex items-center gap-4 mb-8">
                <div className="p-3 rounded-2xl bg-white/5 text-foreground/40">
                   <Info size={20} />
                </div>
                <h3 className="text-lg font-headline font-black text-white uppercase tracking-tight">Product Specifications</h3>
             </div>
             <div className="grid grid-cols-2 gap-8">
                <div className="space-y-1">
                   <p className="text-[10px] font-black text-foreground/30 uppercase tracking-widest">Category</p>
                   <p className="text-white font-bold">{product.category?.name || 'Uncategorized'}</p>
                </div>
                <div className="space-y-1">
                   <p className="text-[10px] font-black text-foreground/30 uppercase tracking-widest">Base Price</p>
                   <p className="text-white font-bold text-xl">ETB {product.unit_price.toLocaleString()}</p>
                </div>
                <div className="col-span-2 space-y-1">
                   <p className="text-[10px] font-black text-foreground/30 uppercase tracking-widest">Description</p>
                   <p className="text-foreground/60 text-sm leading-relaxed">{product.description}</p>
                </div>
             </div>
          </div>
        </div>

        {/* Right Column: Visuals & Actions */}
        <div className="space-y-10">
          {/* Main Product Image */}
          <div className="glass-panel p-2 rounded-[40px] border border-white/5 bg-white/[0.01] overflow-hidden aspect-square group">
             <img 
               src={product.images?.[0] || 'https://via.placeholder.com/600'} 
               className="w-full h-full object-cover rounded-[38px] group-hover:scale-105 transition-transform duration-1000" 
             />
          </div>

          {/* Activity Log */}
          <div className="glass-panel p-8 rounded-[40px] border border-white/5 bg-white/[0.01]">
             <h3 className="text-sm font-headline font-black text-white uppercase tracking-widest mb-6 flex items-center gap-2">
                <BarChart4 size={14} className="text-accent" />
                Recent Activity
             </h3>
             <div className="space-y-6">
                {[
                  { label: 'Price Updated', time: '2 hours ago', icon: <TrendingUp size={12} />, color: 'text-success' },
                  { label: 'Stock Added', time: '1 day ago', icon: <Package size={12} />, color: 'text-accent' },
                  { label: 'Views Spiked', time: '3 days ago', icon: <Zap size={12} />, color: 'text-warning' }
                ].map((act, i) => (
                  <div key={i} className="flex items-center gap-4">
                     <div className={`p-2 rounded-lg bg-white/5 ${act.color}`}>
                        {act.icon}
                     </div>
                     <div>
                        <p className="text-xs font-bold text-white">{act.label}</p>
                        <p className="text-[10px] text-foreground/30 font-bold uppercase">{act.time}</p>
                     </div>
                  </div>
                ))}
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
