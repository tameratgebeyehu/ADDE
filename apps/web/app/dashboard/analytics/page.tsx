'use client';

import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  ShoppingBag, 
  Users, 
  ArrowUpRight,
  Calendar,
  Filter
} from 'lucide-react';

export default function AnalyticsPage() {
  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-headline font-extrabold mb-2">Business Analytics</h1>
          <p className="text-foreground/60">Deep insights into your sales performance and customer trends.</p>
        </div>
        <div className="flex gap-3">
          <button className="bg-surface-container px-4 py-2 rounded-xl border border-white/10 flex items-center gap-2 hover:bg-white/5 transition-colors">
            <Calendar size={18} />
            <span className="text-sm font-medium">Last 30 Days</span>
          </button>
          <button className="bg-surface-container px-4 py-2 rounded-xl border border-white/10 flex items-center gap-2 hover:bg-white/5 transition-colors">
            <Filter size={18} />
            <span className="text-sm font-medium">Filter</span>
          </button>
        </div>
      </div>

      {/* Top Level Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard 
          label="Total Revenue" 
          value="ETB 142,500" 
          change="+14.2%" 
          positive={true} 
          icon={<DollarSign size={20} />} 
        />
        <MetricCard 
          label="Total Orders" 
          value="248" 
          change="+5.1%" 
          positive={true} 
          icon={<ShoppingBag size={20} />} 
        />
        <MetricCard 
          label="Unique Customers" 
          value="182" 
          change="-2.4%" 
          positive={false} 
          icon={<Users size={20} />} 
        />
        <MetricCard 
          label="Avg. Order Value" 
          value="ETB 574" 
          change="+8.9%" 
          positive={true} 
          icon={<TrendingUp size={20} />} 
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Sales Chart */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-headline font-bold">Revenue Growth</h3>
            <div className="flex gap-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-secondary"></div>
                <span className="text-xs text-foreground/40 font-bold uppercase">This Month</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-white/20"></div>
                <span className="text-xs text-foreground/40 font-bold uppercase">Last Month</span>
              </div>
            </div>
          </div>
          
          {/* Mock SVG Chart */}
          <div className="h-64 w-full relative flex items-end justify-between px-2 gap-2">
            {[40, 35, 55, 45, 60, 75, 85, 70, 90, 100, 95, 110].map((h, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2 group">
                <div 
                  style={{ height: `${h}%` }} 
                  className="w-full bg-secondary/20 rounded-t-lg group-hover:bg-secondary transition-all relative overflow-hidden"
                >
                   <div className="absolute top-0 left-0 w-full h-1 bg-secondary shadow-[0_0_10px_rgba(46,125,50,0.5)]"></div>
                </div>
                <span className="text-[10px] text-foreground/20 font-bold uppercase">M{i+1}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top Categories Pie-ish chart */}
        <div className="glass-panel p-6 rounded-2xl">
          <h3 className="text-xl font-headline font-bold mb-8">Sales by Category</h3>
          <div className="space-y-6">
            <CategoryMetric label="Electronics" value="45%" color="bg-secondary" />
            <CategoryMetric label="Traditional Clothing" value="30%" color="bg-accent" />
            <CategoryMetric label="Home & Office" value="15%" color="bg-primary" />
            <CategoryMetric label="Others" value="10%" color="bg-white/20" />
          </div>
          <div className="mt-8 p-4 bg-white/5 rounded-xl border border-white/5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center text-success">
              <ArrowUpRight size={20} />
            </div>
            <p className="text-xs text-foreground/60 leading-relaxed">
              <span className="font-bold text-white">Traditional Clothing</span> is up 12% this week! Consider adding more stock.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-panel p-6 rounded-2xl">
          <h3 className="text-lg font-headline font-bold mb-4">Customer Trust Distribution</h3>
          <div className="flex items-center gap-8 h-40">
            <div className="flex-1 h-full flex flex-col justify-end gap-1">
              <div className="h-[20%] bg-white/10 rounded-t-md"></div>
              <span className="text-[10px] text-center text-foreground/20">L1</span>
            </div>
            <div className="flex-1 h-full flex flex-col justify-end gap-1">
              <div className="h-[45%] bg-white/10 rounded-t-md"></div>
              <span className="text-[10px] text-center text-foreground/20">L2</span>
            </div>
            <div className="flex-1 h-full flex flex-col justify-end gap-1">
              <div className="h-[80%] bg-secondary/40 rounded-t-md border-t-2 border-secondary"></div>
              <span className="text-[10px] text-center text-foreground/40 font-bold">L3</span>
            </div>
            <div className="flex-1 h-full flex flex-col justify-end gap-1">
              <div className="h-[60%] bg-white/10 rounded-t-md"></div>
              <span className="text-[10px] text-center text-foreground/20">L4</span>
            </div>
            <div className="flex-1 h-full flex flex-col justify-end gap-1">
              <div className="h-[15%] bg-white/10 rounded-t-md"></div>
              <span className="text-[10px] text-center text-foreground/20">L5</span>
            </div>
            <div className="flex-2 text-foreground/60 text-sm">
              <p>Most of your customers are <span className="text-white font-bold">Trust Level 3</span>.</p>
              <p className="mt-2 text-xs">Verify more level 4-5 customers to reduce dispute risk.</p>
            </div>
          </div>
        </div>
        
        <div className="glass-panel p-6 rounded-2xl flex items-center justify-between">
           <div>
            <h3 className="text-lg font-headline font-bold mb-1">Weekly Market Pulse</h3>
            <p className="text-sm text-foreground/40 mb-6">Market-wide trends in Ethiopia.</p>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <TrendingUp size={16} className="text-success" />
                <span className="text-sm">Hand-made crafts (⬆ 22%)</span>
              </div>
              <div className="flex items-center gap-3">
                <TrendingDown size={16} className="text-error" />
                <span className="text-sm">Used smartphones (⬇ 8%)</span>
              </div>
            </div>
           </div>
           <div className="w-24 h-24 rounded-full border-4 border-accent/20 border-t-accent flex items-center justify-center animate-[spin_3s_linear_infinite]">
             <span className="text-accent text-xs font-bold">ANALYZING</span>
           </div>
        </div>

        <div className="glass-panel p-6 rounded-2xl md:col-span-2 lg:col-span-1">
          <h3 className="text-lg font-headline font-bold mb-6">Regional Sales Breakdown</h3>
          <div className="space-y-4">
            <RegionBar label="Addis Ababa" value={65} color="bg-secondary" />
            <RegionBar label="Oromia" value={45} color="bg-secondary/60" />
            <RegionBar label="Amhara" value={30} color="bg-secondary/40" />
            <RegionBar label="Dire Dawa" value={20} color="bg-secondary/20" />
            <RegionBar label="Other" value={10} color="bg-white/5" />
          </div>
        </div>
      </div>
    </div>
  );
}

function RegionBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-4">
      <span className="text-[10px] font-bold uppercase tracking-wider text-foreground/40 w-24">{label}</span>
      <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
        <div style={{ width: `${value}%` }} className={`h-full ${color}`}></div>
      </div>
      <span className="text-[10px] font-bold text-foreground/60 w-8">{value}%</span>
    </div>
  );
}

function MetricCard({ label, value, change, positive, icon }: { label: string; value: string; change: string; positive: boolean; icon: React.ReactNode }) {
  return (
    <div className="glass-panel p-6 rounded-2xl relative overflow-hidden group hover:border-secondary/30 transition-all">
      <div className="relative z-10">
        <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-foreground/40 group-hover:text-white transition-colors mb-4">
          {icon}
        </div>
        <p className="text-xs font-bold uppercase tracking-widest text-foreground/40 mb-1">{label}</p>
        <p className="text-2xl font-headline font-extrabold mb-1">{value}</p>
        <div className="flex items-center gap-1">
          {positive ? <TrendingUp size={12} className="text-success" /> : <TrendingDown size={12} className="text-error" />}
          <span className={`text-xs font-bold ${positive ? 'text-success' : 'text-error'}`}>{change}</span>
          <span className="text-[10px] text-foreground/20 uppercase font-bold ml-1">vs last month</span>
        </div>
      </div>
    </div>
  );
}

function CategoryMetric({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-xs font-bold uppercase tracking-wider">
        <span className="text-foreground/60">{label}</span>
        <span className="text-white">{value}</span>
      </div>
      <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
        <div style={{ width: value }} className={`h-full ${color} rounded-full`}></div>
      </div>
    </div>
  );
}
