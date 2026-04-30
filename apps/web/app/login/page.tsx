'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Database } from '@adde/supabase';
import { ChevronLeft, Loader2, Smartphone, QrCode } from 'lucide-react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';

export default function LoginPage() {
  const [loginMethod, setLoginMethod] = useState<'phone' | 'qr'>('phone');
  
  // Phone State
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  
  // QR State
  const [sessionToken, setSessionToken] = useState<string>('');
  
  // Common State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const router = useRouter();
  const supabase = createClientComponentClient<Database>();

  // Initialize QR Session
  useEffect(() => {
    if (loginMethod === 'qr') {
      const initQR = async () => {
        setLoading(true);
        setError(null);
        try {
          const newToken = crypto.randomUUID();
          setSessionToken(newToken);
          
          const { error: insertError } = await supabase
            .from('desktop_sessions')
            .insert({ session_token: newToken, status: 'pending' });
            
          if (insertError) throw insertError;

          // Subscribe to Realtime updates for this specific token
          const channel = supabase.channel(`session_${newToken}`)
            .on(
              'postgres_changes',
              { event: 'UPDATE', schema: 'public', table: 'desktop_sessions', filter: `session_token=eq.${newToken}` },
              async (payload) => {
                if (payload.new.status === 'authenticated' && payload.new.refresh_token) {
                  setLoading(true);
                  // Hydrate session via refresh token passed from mobile
                  const { error: refreshError } = await supabase.auth.refreshSession({ refresh_token: payload.new.refresh_token });
                  
                  if (refreshError) {
                    setError('Authentication handoff failed.');
                    setLoading(false);
                  } else {
                    router.push('/dashboard');
                  }
                }
              }
            )
            .subscribe();

          return () => { supabase.removeChannel(channel); };
        } catch (err: any) {
          setError('Failed to initialize QR session.');
        } finally {
          setLoading(false);
        }
      };
      
      const cleanup = initQR();
      return () => { cleanup.then(fn => fn?.()); };
    }
  }, [loginMethod, supabase, router]);

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const fullPhone = phone.startsWith('+') ? phone : `+251${phone.replace(/^0/, '')}`;
    const { error } = await supabase.auth.signInWithOtp({ phone: fullPhone });
    
    setLoading(false);
    if (error) { setError(error.message); } 
    else { setStep('otp'); }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const fullPhone = phone.startsWith('+') ? phone : `+251${phone.replace(/^0/, '')}`;
    const { error } = await supabase.auth.verifyOtp({ phone: fullPhone, token: otp, type: 'sms' });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      router.push('/dashboard');
    }
  };

  return (
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6 relative overflow-hidden">
      {/* Immersive Background Blobs */}
      <div className="absolute top-0 left-0 w-[800px] h-[800px] bg-primary/10 rounded-full blur-[120px] -translate-x-1/2 -translate-y-1/2 animate-pulse" />
      <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-accent/5 rounded-full blur-[100px] translate-x-1/4 translate-y-1/4" />
      
      <div className="w-full max-w-md relative z-10">
        <Link href="/" className="inline-flex items-center text-[10px] font-black uppercase tracking-[0.2em] text-foreground/40 hover:text-white mb-8 transition-colors group">
          <ChevronLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
          Back to Terminal
        </Link>

        <div className="bg-surface-container/30 backdrop-blur-3xl p-10 rounded-[2.5rem] border border-white/5 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)]">
          <div className="flex justify-center mb-10">
            <div className="w-20 h-20 rounded-2xl bg-primary flex items-center justify-center border border-white/10 shadow-2xl">
              <span className="text-4xl text-accent font-headline font-black">አ</span>
            </div>
          </div>

          <h2 className="text-4xl font-headline font-black text-center mb-2 tracking-tighter">
            {loginMethod === 'qr' ? 'Device Link' : step === 'phone' ? 'Secure Login | ይግቡ' : 'Verification | ማረጋገጫ'}
          </h2>
          <p className="text-center text-[10px] font-bold text-foreground/20 uppercase tracking-[0.3em] mb-10">
            ADDE Trust Protocol v1.0
          </p>

          {/* Toggle Tabs - Premium Steel */}
          <div className="flex p-1.5 bg-white/5 rounded-2xl mb-10 border border-white/5">
            <button
              onClick={() => setLoginMethod('phone')}
              className={`flex-1 flex items-center justify-center py-3 text-xs font-black uppercase tracking-widest rounded-xl transition-all ${loginMethod === 'phone' ? 'bg-primary text-white shadow-xl scale-[1.02]' : 'text-foreground/40 hover:text-white hover:bg-white/5'}`}
            >
              <Smartphone className="w-4 h-4 mr-2" />
              Phone
            </button>
            <button
              onClick={() => setLoginMethod('qr')}
              className={`flex-1 flex items-center justify-center py-3 text-xs font-black uppercase tracking-widest rounded-xl transition-all ${loginMethod === 'qr' ? 'bg-primary text-white shadow-xl scale-[1.02]' : 'text-foreground/40 hover:text-white hover:bg-white/5'}`}
            >
              <QrCode className="w-4 h-4 mr-2" />
              Direct QR
            </button>
          </div>

          {error && (
            <div className="bg-error/10 border border-error/20 text-error text-sm p-4 rounded-lg mb-6">
              {error}
            </div>
          )}

          {loginMethod === 'qr' ? (
            <div className="flex flex-col items-center justify-center py-4">
              {loading && !sessionToken ? (
                <div className="w-48 h-48 rounded-3xl bg-white/5 border border-white/5 flex items-center justify-center animate-pulse">
                  <Loader2 className="w-12 h-12 animate-spin text-primary" />
                </div>
              ) : sessionToken ? (
                <>
                  <div className="relative group">
                    {/* Animated Border Glow */}
                    <div className="absolute -inset-4 bg-gradient-to-r from-primary/20 via-accent/20 to-primary/20 rounded-[2rem] blur-xl opacity-50 group-hover:opacity-100 transition-opacity duration-1000 animate-pulse" />
                    <div className="relative bg-white p-6 rounded-3xl shadow-2xl mb-8 transform group-hover:scale-[1.02] transition-transform duration-500">
                      <QRCodeSVG 
                        value={`adde_auth_${sessionToken}`} 
                        size={200} 
                        bgColor="#ffffff"
                        fgColor="#0a1a13"
                        level="H"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-2 h-2 rounded-full bg-success animate-ping" />
                    <span className="text-[10px] font-black text-success uppercase tracking-widest">Active Link Waiting</span>
                  </div>
                  <p className="text-center text-foreground/40 text-[11px] font-medium max-w-[240px] leading-relaxed">
                    Open the <span className="text-white">ADDE Mobile App</span>, go to <span className="text-accent">Profile</span>, and link this terminal via QR scan.
                  </p>
                </>
              ) : null}
            </div>
          ) : step === 'phone' ? (
            <form onSubmit={handleSendOTP} className="space-y-8">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-foreground/30 mb-3 px-1">
                  Terminal ID / Phone
                </label>
                <div className="relative group">
                  <span className="absolute left-6 top-1/2 -translate-y-1/2 text-foreground/20 font-black text-sm">+251</span>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="911 234 567"
                    className="w-full bg-white/5 border border-white/5 rounded-2xl py-5 pl-24 pr-6 text-xl font-headline font-bold focus:outline-none focus:border-primary/50 focus:bg-white/[0.08] transition-all group-hover:border-white/10"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !phone}
                className="w-full bg-primary text-white py-5 rounded-2xl font-headline font-black text-lg hover:shadow-2xl hover:shadow-primary/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center group overflow-hidden relative"
              >
                <span className="relative z-10">{loading ? <Loader2 className="w-7 h-7 animate-spin" /> : 'Request Access Key | ጀምር'}</span>
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOTP} className="space-y-8">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-foreground/30 mb-3 px-1">
                  Verification Protocol
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="000000"
                  className="w-full bg-white/5 border border-white/5 rounded-2xl py-6 px-6 text-3xl text-center tracking-[0.8em] focus:outline-none focus:border-accent/50 focus:bg-white/[0.08] transition-all font-headline font-black text-accent"
                />
              </div>

              <button
                type="submit"
                disabled={loading || otp.length < 6}
                className="w-full bg-accent text-white py-5 rounded-2xl font-headline font-black text-lg hover:shadow-2xl hover:shadow-accent/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center group overflow-hidden relative"
              >
                <span className="relative z-10">{loading ? <Loader2 className="w-7 h-7 animate-spin" /> : 'Verify Key'}</span>
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
              </button>

              <button
                type="button"
                onClick={() => setStep('phone')}
                className="w-full text-foreground/40 text-sm hover:text-white transition-colors"
              >
                Change phone number
              </button>
            </form>
          )}
        </div>

        <p className="mt-8 text-center text-foreground/40 text-xs leading-relaxed">
          By continuing, you agree to ADDE's Terms of Service and Privacy Policy.<br />
          Standard message and data rates may apply.
        </p>
      </div>
    </div>
  );
}
