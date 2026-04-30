import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-24 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-primary via-background to-background">
      <div className="z-10 max-w-5xl w-full items-center justify-between font-headline text-sm flex">
        <p className="fixed left-0 top-0 flex w-full justify-center border-b border-white/10 bg-gradient-to-b from-surface-container pb-6 pt-8 backdrop-blur-2xl lg:static lg:w-auto lg:rounded-xl lg:border lg:bg-surface-container lg:p-4">
          ADDE Marketplace&nbsp;
          <code className="font-bold text-accent">v1.0.0</code>
        </p>
      </div>

      <div className="relative flex flex-col items-center text-center mt-20">
        <div className="w-20 h-20 rounded-2xl bg-primary flex items-center justify-center border border-white/10 mb-8">
          <span className="text-4xl text-accent">አ</span>
        </div>
        <h1 className="text-6xl font-headline font-extrabold tracking-tighter mb-4 text-white">
          ADDE <span className="text-accent">Web</span>
        </h1>
        <p className="text-xl text-foreground/60 max-w-md mb-12">
          Ethiopia's premium trust-first marketplace. Seller Dashboard and Admin Panel coming soon.
        </p>
        
        <div className="flex gap-4">
          <Link 
            href="/login" 
            className="px-8 py-4 bg-secondary text-white rounded-full font-headline font-bold hover:opacity-90 transition-opacity"
          >
            Access Dashboard
          </Link>
          <button className="px-8 py-4 bg-surface-container text-white rounded-full font-headline font-bold border border-white/10 hover:bg-surface-high transition-colors">
            Learn More
          </button>
        </div>
      </div>

      <div className="mt-32 grid text-center lg:max-w-5xl lg:w-full lg:mb-0 lg:grid-cols-4 lg:text-left gap-8">
        <FeatureCard 
          title="Seller Center" 
          description="Manage your inventory, track sales, and analyze performance."
        />
        <FeatureCard 
          title="Trust & Safety" 
          description="Review verification requests and handle dispute resolution."
        />
        <FeatureCard 
          title="Marketplace" 
          description="Browse and purchase products directly from verified sellers."
        />
        <FeatureCard 
          title="Analytics" 
          description="Get deep insights into market trends and user behavior."
        />
      </div>
    </main>
  );
}

function FeatureCard({ title, description }: { title: string; description: string }) {
  return (
    <div className="group rounded-xl border border-transparent px-5 py-4 transition-colors hover:border-white/10 hover:bg-surface-container">
      <h2 className={`mb-3 text-2xl font-headline font-semibold`}>
        {title}{' '}
        <span className="inline-block transition-transform group-hover:translate-x-1 motion-reduce:transform-none">
          -&gt;
        </span>
      </h2>
      <p className={`m-0 max-w-[30ch] text-sm opacity-50`}>
        {description}
      </p>
    </div>
  );
}
