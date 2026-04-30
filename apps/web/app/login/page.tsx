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
    <div className="min-h-screen bg-background flex items-center justify-center p-6 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-primary/20 via-background to-background">
      <div className="w-full max-w-md">
        <Link href="/" className="inline-flex items-center text-foreground/60 hover:text-white mb-8 transition-colors group">
          <ChevronLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
          Back to Home
        </Link>

        <div className="glass-panel p-8 rounded-2xl shadow-2xl">
          <div className="flex justify-center mb-8">
            <div className="w-16 h-16 rounded-xl bg-primary flex items-center justify-center border border-white/10">
              <span className="text-2xl text-accent">አ</span>
            </div>
          </div>

          <h2 className="text-3xl font-headline font-bold text-center mb-6">
            {loginMethod === 'qr' ? 'Connect Device' : step === 'phone' ? 'Welcome Back' : 'Verify Identity'}
          </h2>

          {/* Toggle Tabs */}
          <div className="flex p-1 bg-surface-container rounded-lg mb-8">
            <button
              onClick={() => setLoginMethod('phone')}
              className={`flex-1 flex items-center justify-center py-2 text-sm font-medium rounded-md transition-colors ${loginMethod === 'phone' ? 'bg-primary text-white shadow' : 'text-foreground/60 hover:text-white'}`}
            >
              <Smartphone className="w-4 h-4 mr-2" />
              Phone Number
            </button>
            <button
              onClick={() => setLoginMethod('qr')}
              className={`flex-1 flex items-center justify-center py-2 text-sm font-medium rounded-md transition-colors ${loginMethod === 'qr' ? 'bg-primary text-white shadow' : 'text-foreground/60 hover:text-white'}`}
            >
              <QrCode className="w-4 h-4 mr-2" />
              Scan QR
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
                <Loader2 className="w-12 h-12 animate-spin text-primary" />
              ) : sessionToken ? (
                <>
                  <div className="bg-white p-4 rounded-xl shadow-lg mb-6">
                    <QRCodeSVG 
                      value={`adde_auth_${sessionToken}`} 
                      size={200} 
                      bgColor="#ffffff"
                      fgColor="#0a1a13"
                      level="H"
                    />
                  </div>
                  <p className="text-center text-foreground/60 text-sm max-w-xs">
                    Open the ADDE Mobile App, go to Profile, and tap the QR Scanner icon to log in securely.
                  </p>
                </>
              ) : null}
            </div>
          ) : step === 'phone' ? (
            <form onSubmit={handleSendOTP} className="space-y-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-foreground/40 mb-2">
                  Phone Number
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground/40">🇪🇹 +251</span>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="911 234 567"
                    className="w-full bg-surface-container border border-white/10 rounded-xl py-4 pl-24 pr-4 text-lg focus:outline-none focus:border-secondary transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !phone}
                className="w-full bg-secondary text-white py-4 rounded-full font-headline font-bold text-lg hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : 'Send Code'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOTP} className="space-y-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-foreground/40 mb-2">
                  Verification Code
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="000000"
                  className="w-full bg-surface-container border border-white/10 rounded-xl py-4 px-4 text-2xl text-center tracking-[1em] focus:outline-none focus:border-secondary transition-colors font-mono"
                />
              </div>

              <button
                type="submit"
                disabled={loading || otp.length < 6}
                className="w-full bg-secondary text-white py-4 rounded-full font-headline font-bold text-lg hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : 'Verify & Continue'}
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
