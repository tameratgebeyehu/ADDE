import Link from 'next/link';
import { Search, Zap, Shield, Globe, Cpu, ArrowRight, CheckCircle, Package, Truck } from 'lucide-react';
import { ProductCard } from './components/ProductCard'; // Assuming we have or will create this

export default function Home() {
  return (
    <main className="min-h-screen bg-background text-foreground selection:bg-primary selection:text-white">
      {/* Premium Navigation */}
      <nav className="fixed top-0 w-full z-50 border-b border-white/5 bg-background/50 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center border border-white/10">
              <span className="text-xl font-headline font-bold text-accent">አ</span>
            </div>
            <span className="text-2xl font-headline font-extrabold tracking-tight">ADDE</span>
          </div>
          
          <div className="hidden md:flex items-center gap-8">
            <Link href="#features" className="text-sm font-medium opacity-60 hover:opacity-100 transition-opacity">Features</Link>
            <Link href="#logistics" className="text-sm font-medium opacity-60 hover:opacity-100 transition-opacity">Logistics</Link>
            <Link href="#trust" className="text-sm font-medium opacity-60 hover:opacity-100 transition-opacity">Trust Engine</Link>
            <Link 
              href="/login" 
              className="px-6 py-2.5 bg-primary text-white rounded-full font-headline font-bold text-sm border border-white/10 hover:shadow-lg hover:shadow-primary/20 transition-all"
            >
              Seller Dashboard
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-40 pb-20 overflow-hidden">
        {/* Background Blobs */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/20 rounded-full blur-[120px] -mr-40 -mt-40 animate-pulse" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-secondary/10 rounded-full blur-[100px] -ml-40 -mb-40" />

        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="flex flex-col items-center text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-container border border-white/5 mb-8 animate-bounce">
              <Zap size={14} className="text-accent" />
              <span className="text-[10px] font-black tracking-widest text-white uppercase">V1.0.0 Now Live</span>
            </div>

            <h1 className="text-6xl md:text-8xl font-headline font-extrabold tracking-tighter mb-8 leading-[0.9]">
              The Future of <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Ethiopian</span><br />
              Commerce.
            </h1>
            
            <p className="text-xl md:text-2xl text-foreground/60 max-w-2xl mb-12 font-body leading-relaxed">
              Experience the first trust-first marketplace in Ethiopia. Powered by AI search, 
              secure handshakes, and global logistics.
            </p>

            {/* Semantic Search Preview */}
            <div className="w-full max-w-3xl p-2 rounded-2xl bg-surface-container/50 border border-white/10 backdrop-blur-sm shadow-2xl mb-20 group">
              <div className="flex items-center gap-4 px-6 h-16">
                <Search className="text-foreground/40 group-hover:text-primary transition-colors" />
                <div className="flex-1 text-left">
                  <span className="text-foreground/30 font-medium">Search "Handmade leather boots from Addis"</span>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/20">
                  <Cpu size={14} className="text-primary" />
                  <span className="text-[10px] font-bold text-primary uppercase">Semantic AI</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section id="features" className="py-20 bg-surface-container/30">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-3 gap-8">
            <FeatureItem 
              icon={<Shield size={24} className="text-success" />}
              title="Verified Trust"
              desc="Every seller undergoes a rigorous identity verification pipeline to ensure 100% platform integrity."
            />
            <FeatureItem 
              icon={<Globe size={24} className="text-primary" />}
              title="Global Logistics"
              desc="Integrated international tracking and customs clearance. Ethiopia to the world, simplified."
            />
            <FeatureItem 
              icon={<Cpu size={24} className="text-accent" />}
              title="AI Discovery"
              desc="Semantic search that understands your intent. Find exactly what you need without matching keywords."
            />
          </div>
        </div>
      </section>

      {/* Logistics Spotlight */}
      <section id="logistics" className="py-32 border-y border-white/5">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center gap-20">
          <div className="flex-1">
            <h2 className="text-4xl md:text-5xl font-headline font-bold mb-6">
              Global Shipping,<br />
              Local Confidence.
            </h2>
            <p className="text-lg text-foreground/60 mb-8 leading-relaxed">
              From the Bole International Hub to any destination worldwide. Track your global journey 
              with millisecond-precision status updates.
            </p>
            <div className="space-y-4">
              <LogisticsPoint label="Real-time DHL/FedEx/EMS Integration" />
              <LogisticsPoint label="Customs Clearance Assistance" />
              <LogisticsPoint label="Verified Export Documentation" />
            </div>
          </div>
          
          <div className="flex-1 w-full aspect-square rounded-3xl bg-surface-container border border-white/10 relative overflow-hidden group">
            {/* Visual Logistics Mockup */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-64 h-64 rounded-full bg-primary/20 animate-ping absolute" />
              <Package size={80} className="text-primary z-10" />
              <div className="absolute top-10 left-10 p-4 bg-background/80 backdrop-blur rounded-xl border border-white/10 shadow-xl">
                <div className="flex items-center gap-2">
                  <CheckCircle size={14} className="text-success" />
                  <span className="text-xs font-bold uppercase tracking-widest opacity-60">Arrived at Hub</span>
                </div>
                <p className="text-sm font-bold mt-1">Addis Ababa, ET</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-20 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center border border-white/10">
              <span className="text-sm font-headline font-bold text-accent">አ</span>
            </div>
            <span className="text-xl font-headline font-extrabold tracking-tight">ADDE</span>
          </div>
          <p className="text-sm text-foreground/40 font-medium">
            &copy; 2026 ADDE Marketplace. All rights reserved. Built for Ethiopia.
          </p>
          <div className="flex gap-6">
            <Link href="#" className="text-sm opacity-40 hover:opacity-100 transition-opacity">Terms</Link>
            <Link href="#" className="text-sm opacity-40 hover:opacity-100 transition-opacity">Privacy</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}

function FeatureItem({ icon, title, desc }: any) {
  return (
    <div className="p-8 rounded-2xl bg-surface-container/20 border border-white/5 hover:border-primary/20 transition-all hover:translate-y-[-4px]">
      <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center mb-6 shadow-inner">
        {icon}
      </div>
      <h3 className="text-xl font-headline font-bold mb-4">{title}</h3>
      <p className="text-foreground/50 text-sm leading-relaxed">{desc}</p>
    </div>
  );
}

function LogisticsPoint({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-5 h-5 rounded-full bg-success/20 flex items-center justify-center">
        <CheckCircle size={12} className="text-success" />
      </div>
      <span className="text-sm font-medium opacity-80">{label}</span>
    </div>
  );
}
