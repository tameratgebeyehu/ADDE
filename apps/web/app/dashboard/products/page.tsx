'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Database, Product, Store } from '@adde/supabase';
import { Plus, Search, MoreVertical, Edit2, Trash2, ExternalLink, Star } from 'lucide-react';
import Image from 'next/image';

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [store, setStore] = useState<Store | null>(null);
  
  const supabase = createClientComponentClient<Database>();

  useEffect(() => {
    async function loadProducts() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data: storeData } = await supabase
        .from('stores')
        .select('*')
        .eq('owner_id', session.user.id)
        .single();

      if (storeData) {
        setStore(storeData);
        const { data: productsData } = await supabase
          .from('products')
          .select('*')
          .eq('store_id', storeData.id)
          .order('created_at', { ascending: false });
        
        if (productsData) setProducts(productsData);
      }
      setLoading(false);
    }

    loadProducts();
  }, []);


  const togglePromote = async (productId: string, currentState: boolean) => {
    // In a real app, this would deduct Trust Points first
    const { error } = await supabase
      .from('products')
      .update({ is_promoted: !currentState })
      .eq('id', productId);
      
    if (!error) {
      setProducts(products.map(p => p.id === productId ? { ...p, is_promoted: !currentState } : p));
      alert(!currentState ? 'Product promoted! (-50 Trust Points)' : 'Promotion removed.');
    }
  };

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-headline font-extrabold mb-2">My Products</h1>
          <p className="text-foreground/60">Manage your inventory and product listings.</p>
        </div>
        <button className="bg-secondary text-white px-6 py-3 rounded-full font-headline font-bold flex items-center gap-2 hover:opacity-90 transition-opacity">
          <Plus size={20} />
          Add New Product
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground/40" size={20} />
          <input 
            type="text" 
            placeholder="Search products..." 
            className="w-full bg-surface-container/50 border border-white/10 rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:border-secondary transition-colors"
          />
        </div>
        <select className="bg-surface-container/50 border border-white/10 rounded-xl px-4 focus:outline-none focus:border-secondary">
          <option>All Categories</option>
          <option>Electronics</option>
          <option>Fashion</option>
          <option>Home</option>
        </select>
        <select className="bg-surface-container/50 border border-white/10 rounded-xl px-4 focus:outline-none focus:border-secondary">
          <option>Status: All</option>
          <option>Active</option>
          <option>Inactive</option>
          <option>Out of Stock</option>
        </select>
      </div>

      {/* Products Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-white/5 text-xs font-bold uppercase tracking-widest text-foreground/40">
              <th className="px-6 py-4">Product</th>
              <th className="px-6 py-4">Category</th>
              <th className="px-6 py-4">Price</th>
              <th className="px-6 py-4">Stock</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center">
                  <div className="inline-block w-6 h-6 border-2 border-secondary border-t-transparent rounded-full animate-spin"></div>
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-foreground/40 italic">
                  You haven't added any products yet.
                </td>
              </tr>
            ) : (
              products.map((product) => (
                <tr key={product.id} className="hover:bg-white/5 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-lg bg-surface-high overflow-hidden border border-white/5 relative">
                        {product.images?.[0] ? (
                          <img src={product.images[0]} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xl">📦</div>
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold">{product.title}</p>
                          {product.is_promoted && (
                            <span className="bg-accent/20 text-accent text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider flex items-center gap-1">
                              <Star size={10} className="fill-accent" /> Promoted
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-foreground/40">ID: {product.id.slice(0, 8)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-foreground/60">{product.category}</td>
                  <td className="px-6 py-4 font-headline font-bold">ETB {product.price.toLocaleString()}</td>
                  <td className="px-6 py-4">
                    <span className={`text-sm ${product.stock < 5 ? 'text-error font-bold' : 'text-foreground/60'}`}>
                      {product.stock} units
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                      product.is_active ? 'bg-success/10 text-success' : 'bg-error/10 text-error'
                    }`}>
                      {product.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => togglePromote(product.id, product.is_promoted || false)}
                        className={`p-2 rounded-lg transition-colors ${
                          product.is_promoted 
                            ? 'bg-accent/10 text-accent hover:bg-accent/20' 
                            : 'hover:bg-white/10 text-foreground/40 hover:text-accent'
                        }`}
                        title={product.is_promoted ? "Remove Promotion" : "Promote (-50 Trust Points)"}
                      >
                        <Star size={18} className={product.is_promoted ? "fill-accent" : ""} />
                      </button>
                      <button className="p-2 hover:bg-white/10 rounded-lg text-foreground/40 hover:text-white transition-colors">
                        <Edit2 size={18} />
                      </button>
                      <button className="p-2 hover:bg-white/10 rounded-lg text-foreground/40 hover:text-error transition-colors">
                        <Trash2 size={18} />
                      </button>
                      <button className="p-2 hover:bg-white/10 rounded-lg text-foreground/40 hover:text-accent transition-colors">
                        <MoreVertical size={18} />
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
