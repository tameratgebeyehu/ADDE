'use client';

import { useState, useEffect } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  Search, 
  Sparkles, 
  Filter, 
  LayoutGrid, 
  List, 
  ArrowUpDown,
  Zap,
  ShoppingBag,
  Star,
  ChevronRight,
  TrendingUp,
  Cpu
} from 'lucide-react';
import Link from 'next/link';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isAiEnhanced, setIsAiEnhanced] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');

  const supabase = createClientComponentClient();

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query) return;

    setLoading(true);
    
    // In a real app, we would generate embeddings for the query via an Edge Function
    // For this demonstration, we'll use a standard search or simulate the vector match
    // since we don't have the embedding generator locally.
    
    const { data, error } = await supabase
      .from('products')
      .select('*, stores(name, is_verified, trust_level)')
      .ilike('title', `%${query}%`)
      .eq('is_active', true)
      .limit(20);

    if (data) setResults(data);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Search Header - Premium Glass */}
      <div className="sticky top-0 z-40 bg-background/80 backdrop-blur-3xl border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <form onSubmit={handleSearch} className="relative group">
            <input 
              type="text"
              placeholder={isAiEnhanced ? "Describe what you're looking for... (e.g. 'A sleek laptop for creative work')" : "Search products..."}
              className="w-full h-16 bg-white/5 border border-white/10 rounded-[24px] px-14 text-lg text-white outline-none focus:border-primary/50 focus:bg-white/[0.07] transition-all"
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-foreground/40 group-focus-within:text-primary transition-colors" size={20} />
            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
               <button 
                 type="button"
                 onClick={() => setIsAiEnhanced(!isAiEnhanced)}
                 className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all ${isAiEnhanced ? 'bg-primary/10 border-primary text-primary shadow-lg shadow-primary/10' : 'bg-white/5 border-white/10 text-foreground/40'}`}
               >
                 <Cpu size={14} className={isAiEnhanced ? 'animate-pulse' : ''} />
                 <span className="text-[10px] font-black uppercase tracking-widest">AI Enhanced</span>
               </button>
            </div>
          </form>

          <div className="flex items-center gap-4 mt-6 overflow-x-auto pb-2 scrollbar-hide">
             {['All', 'Electronics', 'Fashion', 'Home', 'Beauty', 'Sports'].map(cat => (
               <button 
                 key={cat}
                 onClick={() => setActiveCategory(cat)}
                 className={`whitespace-nowrap px-6 py-2 rounded-full text-xs font-bold transition-all ${activeCategory === cat ? 'bg-white text-black' : 'bg-white/5 text-foreground/40 hover:bg-white/10'}`}
               >
                 {cat}
               </button>
             ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 mt-12">
        {/* Results Header */}
        <div className="flex justify-between items-center mb-10">
          <div>
            <h2 className="text-2xl font-headline font-black text-white tracking-tight">
              {query ? `Results for "${query}"` : 'Marketplace Discovery'}
            </h2>
            <p className="text-sm text-foreground/40 mt-1">Found {results.length} items optimized for your preferences</p>
          </div>
          <div className="flex items-center gap-3">
             <button className="p-3 rounded-xl bg-white/5 border border-white/10 text-foreground/40 hover:text-white transition-all"><Filter size={18} /></button>
             <button className="p-3 rounded-xl bg-white/5 border border-white/10 text-foreground/40 hover:text-white transition-all"><ArrowUpDown size={18} /></button>
          </div>
        </div>

        {/* Results Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[1,2,3,4,5,6,7,8].map(i => <SearchSkeleton key={i} />)}
          </div>
        ) : results.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {results.map((product) => (
              <ProductResultCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="text-center py-40">
             <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-6 text-foreground/20">
                <Search size={40} />
             </div>
             <h3 className="text-xl font-headline font-bold text-white mb-2">No items found</h3>
             <p className="text-foreground/40 max-w-xs mx-auto text-sm leading-relaxed">Try adjusting your search or description for better AI matching results.</p>
          </div>
        )}

        {/* AI Recommendations Section */}
        {!query && (
          <div className="mt-20">
             <div className="flex items-center gap-3 mb-10">
                <div className="p-3 rounded-2xl bg-primary/10 text-primary"><Sparkles size={24} /></div>
                <div>
                   <h3 className="text-xl font-headline font-black text-white uppercase tracking-tighter">AI Pulse Recommendations</h3>
                   <p className="text-[10px] font-black text-foreground/30 uppercase tracking-widest">Personalized for you</p>
                </div>
             </div>
             <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <RecommendationCard title="Tech Gadgets" subtitle="Based on your interest in Apple" icon={<Cpu />} color="bg-secondary" />
                <RecommendationCard title="Summer Styles" subtitle="Trending in your region" icon={<TrendingUp />} color="bg-accent" />
                <RecommendationCard title="Verified Picks" subtitle="Top trusted local sellers" icon={<Star />} color="bg-success" />
             </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ProductResultCard({ product }: { product: any }) {
  return (
    <Link 
      href={`/product/${product.id}`}
      className="group glass-panel rounded-[32px] overflow-hidden border border-white/5 bg-white/[0.02] hover:bg-white/[0.05] transition-all hover:scale-[1.02]"
    >
      <div className="aspect-square overflow-hidden relative">
        <img 
          src={product.images?.[0]} 
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
          alt={product.title}
        />
        {product.stores?.is_verified && (
          <div className="absolute top-4 left-4 bg-primary text-white text-[8px] font-black px-2 py-1 rounded-full border border-white/10 shadow-lg uppercase tracking-widest flex items-center gap-1">
             <Star size={8} fill="currentColor" /> Verified
          </div>
        )}
      </div>
      <div className="p-6">
        <div className="flex justify-between items-start gap-2 mb-2">
          <h3 className="font-headline font-bold text-white leading-tight line-clamp-2 group-hover:text-primary transition-colors">{product.title}</h3>
          <span className="text-xs font-black text-accent uppercase tracking-tighter shrink-0">ETB {product.price.toLocaleString()}</span>
        </div>
        <div className="flex items-center gap-2 mb-4">
           <div className="w-4 h-4 rounded-full bg-white/10 overflow-hidden shrink-0">
              <img src={product.stores?.avatar_url || "https://images.unsplash.com/photo-1633332755192-727a05c4013d?q=80&w=200&auto=format&fit=crop"} className="w-full h-full object-cover" />
           </div>
           <span className="text-[10px] font-bold text-foreground/40 uppercase tracking-tight truncate">{product.stores?.name}</span>
        </div>
        <div className="flex items-center justify-between pt-4 border-t border-white/5">
           <div className="flex items-center gap-1">
              {[1,2,3,4,5].map(i => <Star key={i} size={8} className="text-secondary" fill={i <= 4 ? "currentColor" : "none"} />)}
              <span className="text-[9px] font-black text-foreground/30 ml-1">4.8</span>
           </div>
           <button className="p-2 rounded-lg bg-white/5 text-foreground/40 group-hover:text-primary group-hover:bg-primary/10 transition-all">
              <ShoppingBag size={14} />
           </button>
        </div>
      </div>
    </Link>
  );
}

function RecommendationCard({ title, subtitle, icon, color }: any) {
  return (
    <div className="glass-panel p-8 rounded-[40px] border border-white/5 bg-gradient-to-br from-white/[0.03] to-transparent group cursor-pointer hover:bg-white/[0.05] transition-all">
       <div className={`p-4 rounded-2xl ${color} text-white w-fit mb-6 shadow-xl shadow-${color.split('-')[1]}/20 group-hover:scale-110 transition-transform`}>
          {icon}
       </div>
       <h4 className="text-xl font-headline font-black text-white mb-1">{title}</h4>
       <p className="text-xs text-foreground/40 font-medium mb-6">{subtitle}</p>
       <div className="flex items-center gap-2 text-primary text-[10px] font-black uppercase tracking-widest">
          Explore Now <ChevronRight size={12} />
       </div>
    </div>
  );
}

function SearchSkeleton() {
  return (
    <div className="glass-panel rounded-[32px] overflow-hidden border border-white/5 bg-white/[0.02] animate-pulse">
      <div className="aspect-square bg-white/5" />
      <div className="p-6 space-y-4">
        <div className="h-4 bg-white/5 rounded w-3/4" />
        <div className="h-3 bg-white/5 rounded w-1/2" />
        <div className="pt-4 border-t border-white/5 flex justify-between">
           <div className="h-2 bg-white/5 rounded w-1/4" />
           <div className="h-6 w-6 bg-white/5 rounded" />
        </div>
      </div>
    </div>
  );
}
