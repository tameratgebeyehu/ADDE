'use client';

import { useEffect, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Database, Product, Store } from '@adde/supabase';
import { Plus, Search, MoreVertical, Edit2, Trash2, ExternalLink, Star, Eye, Edit3, Package } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [store, setStore] = useState<Store | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [tierLimits, setTierLimits] = useState<any>(null);
  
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
        
        // Load Profile for subscription info
        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();
        
        if (profileData) {
          setProfile(profileData);
          // Load Tier Limits
          const { data: tierData } = await supabase
            .from('subscription_tiers')
            .select('*')
            .eq('id', profileData.subscription_tier)
            .single();
          if (tierData) setTierLimits(tierData);
        }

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
    if (currentState) {
      // Just turn off for free
      const { error } = await supabase
        .from('products')
        .update({ is_promoted: false })
        .eq('id', productId);
      
      if (!error) {
        setProducts(products.map(p => p.id === productId ? { ...p, is_promoted: false } : p));
      }
      return;
    }

    // Promotion cost: ETB 50
    const PROMOTION_COST = 50;

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    // 1. Check wallet
    const { data: wallet } = await supabase
      .from('wallets')
      .select('id, balance')
      .eq('user_id', session.user.id)
      .single();

    if (!wallet || wallet.balance < PROMOTION_COST) {
      alert('Insufficient wallet balance to promote (Cost: ETB 50). Please top up your wallet.');
      return;
    }

    // 2. Perform transaction
    const { error: txError } = await supabase.rpc('promote_product_wallet_tx', {
      p_user_id: session.user.id,
      p_wallet_id: wallet.id,
      p_product_id: productId,
      p_amount: PROMOTION_COST
    });

    if (txError) {
      alert('Error promoting product: ' + txError.message);
    } else {
      setProducts(products.map(p => p.id === productId ? { ...p, is_promoted: true } : p));
      alert('Product promoted successfully! ETB 50 deducted from your wallet.');
    }
  };

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newProduct, setNewProduct] = useState({
    title: '',
    category: 'Electronics',
    price: '',
    stock: '',
    description: ''
  });
  const [isGenerating, setIsGenerating] = useState(false);

  const generateAI = async () => {
    if (!newProduct.title) {
      alert('Please enter a title first.');
      return;
    }
    setIsGenerating(true);
    // Simulate AI generation
    setTimeout(() => {
      const descs = [
        `Experience premium performance with the all-new ${newProduct.title}. Designed for the modern Ethiopian lifestyle, it combines durability with elegant aesthetics. Perfect for those who demand quality without compromise.`,
        `The ${newProduct.title} represents the pinnacle of craftsmanship in ${newProduct.category}. Featuring state-of-the-art materials and a focus on user experience, it's the ideal choice for professionals and enthusiasts alike.`,
        `Upgrade your daily routine with the ${newProduct.title}. Built to last and styled to impress, this is the ultimate ${newProduct.category} essential for any ADDE customer.`
      ];
      setNewProduct({ ...newProduct, description: descs[Math.floor(Math.random() * descs.length)] });
      setIsGenerating(false);
    }, 1500);
  };

  const handleAddProduct = async () => {
    if (!newProduct.title || !newProduct.price) return;
    
    const { data: { session } } = await supabase.auth.getSession();
    if (!session || !store) return;

    const { data, error } = await supabase.from('products').insert({
      store_id: store.id,
      title: newProduct.title,
      category: newProduct.category,
      price: parseFloat(newProduct.price),
      stock: parseInt(newProduct.stock) || 0,
      description: newProduct.description,
      is_active: true
    }).select();

    if (error) {
      alert(error.message || 'Failed to create product. Check your listing limits.');
    } else {
      setIsModalOpen(false);
      window.location.reload();
    }
  };

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-headline font-extrabold mb-2">My Products</h1>
          <p className="text-foreground/60">Manage your inventory and product listings.</p>
        </div>
        <div className="flex items-center gap-4">
          {tierLimits && (
            <div className="text-right hidden sm:block">
              <p className="text-xs font-bold text-foreground/40 uppercase tracking-widest mb-1">
                {tierLimits.name} Plan Usage
              </p>
              <div className="flex items-center gap-3">
                <div className="w-32 h-2 bg-white/5 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-1000 ${
                      (products.length / (tierLimits.listing_limit === -1 ? products.length || 1 : tierLimits.listing_limit)) > 0.8 
                        ? 'bg-error' : 'bg-secondary'
                    }`}
                    style={{ width: `${tierLimits.listing_limit === -1 ? 100 : (products.length / tierLimits.listing_limit) * 100}%` }}
                  />
                </div>
                <p className="text-sm font-bold">
                  {products.length} / {tierLimits.listing_limit === -1 ? '∞' : tierLimits.listing_limit}
                </p>
              </div>
            </div>
          )}
          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-secondary text-white px-6 py-3 rounded-full font-headline font-bold flex items-center gap-2 hover:opacity-90 transition-opacity"
          >
            <Plus size={20} />
            Add New Product
          </button>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-background/80 backdrop-blur-md" onClick={() => setIsModalOpen(false)} />
          <div className="glass-panel w-full max-w-2xl rounded-3xl overflow-hidden relative animate-in fade-in zoom-in duration-300">
            <div className="p-8 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-headline font-bold">Add Product</h2>
                <div className="flex items-center gap-2 bg-accent/10 px-3 py-1 rounded-full text-accent text-xs font-bold uppercase tracking-wider">
                  <Star size={12} className="fill-accent" /> AI Assistant Enabled
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground/60">Product Title</label>
                  <input 
                    type="text" 
                    value={newProduct.title}
                    onChange={e => setNewProduct({...newProduct, title: e.target.value})}
                    placeholder="e.g. iPhone 15 Pro Max" 
                    className="w-full bg-surface-container/50 border border-white/10 rounded-xl py-3 px-4 focus:outline-none focus:border-secondary"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground/60">Category</label>
                  <select 
                    value={newProduct.category}
                    onChange={e => setNewProduct({...newProduct, category: e.target.value})}
                    className="w-full bg-surface-container/50 border border-white/10 rounded-xl py-3 px-4 focus:outline-none focus:border-secondary"
                  >
                    <option>Electronics</option>
                    <option>Fashion</option>
                    <option>Home</option>
                    <option>Automotive</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground/60">Price (ETB)</label>
                  <input 
                    type="number" 
                    value={newProduct.price}
                    onChange={e => setNewProduct({...newProduct, price: e.target.value})}
                    placeholder="0.00" 
                    className="w-full bg-surface-container/50 border border-white/10 rounded-xl py-3 px-4 focus:outline-none focus:border-secondary"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground/60">Stock Units</label>
                  <input 
                    type="number" 
                    value={newProduct.stock}
                    onChange={e => setNewProduct({...newProduct, stock: e.target.value})}
                    placeholder="0" 
                    className="w-full bg-surface-container/50 border border-white/10 rounded-xl py-3 px-4 focus:outline-none focus:border-secondary"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-bold text-foreground/60">Description</label>
                  <button 
                    onClick={generateAI}
                    disabled={isGenerating}
                    className="text-xs font-bold text-accent flex items-center gap-1 hover:underline disabled:opacity-50"
                  >
                    {isGenerating ? 'Analyzing...' : <><Zap size={12} /> Generate with AI</>}
                  </button>
                </div>
                <textarea 
                  rows={4}
                  value={newProduct.description}
                  onChange={e => setNewProduct({...newProduct, description: e.target.value})}
                  placeholder="Tell buyers about your product..." 
                  className="w-full bg-surface-container/50 border border-white/10 rounded-xl py-3 px-4 focus:outline-none focus:border-secondary resize-none"
                />
              </div>

              <div className="flex items-center gap-4 pt-4">
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-4 border border-white/10 rounded-xl font-bold hover:bg-white/5 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleAddProduct}
                  className="flex-1 py-4 bg-secondary text-white rounded-xl font-bold hover:opacity-90 transition-opacity"
                >
                  Create Listing
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
                          <div className="w-full h-full flex items-center justify-center text-foreground/20"><Package size={24} /></div>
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
                      <Link 
                        href={`/dashboard/products/${product.id}`}
                        className="p-2 bg-white/5 text-foreground/40 rounded-lg hover:bg-white/10 hover:text-white transition-all"
                      >
                        <Eye size={16} />
                      </Link>
                      <button className="p-2 bg-white/5 text-foreground/40 rounded-lg hover:bg-white/10 hover:text-white transition-all">
                        <Edit3 size={16} />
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
