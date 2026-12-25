import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, BarChart3, CheckSquare, Dumbbell, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { Input, Label } from '@/components/ui/inputs';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { CinematicBackdrop } from '@/components/experience/CinematicBackdrop';
import { CursorSpotlight, TiltCard3D } from '@/components/motion/MotionPrimitives';
import { PowerCore } from '@/components/experience/PowerCore';

const highlights = [
  { icon: CheckSquare, title: 'AI-powered task management' },
  { icon: Dumbbell, title: 'Gym and habit tracking' },
  { icon: BarChart3, title: 'Monthly analytics and ML insights' },
];

export function AuthPage() {
  const { signIn, signUp, enterDemoMode, isSupabaseReady } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const res = mode === 'login' ? await signIn(email, password) : await signUp(email, password, fullName);
      if (res.error) setError(res.error);
      else {
        toast.success(mode === 'login' ? 'Signed in successfully' : 'Account created! Check your email if verification is enabled.');
        if (mode === 'login') navigate('/');
      }
    } catch {
      setError('Unable to complete the request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="experience-page auth-experience">
      <CinematicBackdrop /><CursorSpotlight />
      <main className="auth-layout">
        <section className="auth-story">
          <Link to="/landing" className="experience-brand"><BrandLogo size="lg" /><span>TaskFlow <b>AI</b></span></Link>
          <div className="auth-story-copy">
            <div className="experience-eyebrow">YOUR WORKSPACE</div>
            <h1>Your productivity.<br /><span className="hero-gradient">Reimagined with AI.</span></h1>
            <p>One intelligent workspace for your tasks, schedule, fitness and progress.</p>
            <div className="auth-highlights">
              {highlights.map(({ icon: Icon, title }) => <div key={title}><span><Icon size={18} /></span>{title}</div>)}
            </div>
          </div>
          <div className="auth-orbit"><PowerCore /></div>
        </section>
        <section className="auth-form-area">
          <Link to="/landing" className="auth-back"><ArrowLeft size={15} /> Back to overview</Link>
          <TiltCard3D maxTilt={2}>
            <div className="auth-card">
              <div className="experience-eyebrow">ACCOUNT ACCESS</div>
              <h2>{mode === 'login' ? 'Welcome back' : 'Create account'}</h2>
              <p className="auth-intro">{mode === 'login' ? 'Sign in to open your workspace.' : 'Set up your TaskFlow workspace.'}</p>
              {!isSupabaseReady && <p className="auth-notice">Supabase is not configured. Demo mode is available below.</p>}
              <form onSubmit={handleSubmit} className="auth-form">
                <AnimatePresence initial={false}>
                  {mode === 'register' && <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                    <div className="auth-field"><Label htmlFor="full-name">Full name</Label>
                      <Input id="full-name" autoComplete="name" required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your name" /></div>
                  </motion.div>}
                </AnimatePresence>
                <div className="auth-field"><Label htmlFor="email">Email address</Label>
                  <Input id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></div>
                <div className="auth-field"><Label htmlFor="password">Password</Label>
                  <div className="password-wrap">
                    <Input id="password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={6} value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" />
                    <button type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                  </div>
                </div>
                {error && <p role="alert" className="auth-error">{error}</p>}
                <button className="experience-primary auth-submit" disabled={submitting || !isSupabaseReady} type="submit">
                  {submitting ? <><LoaderCircle className="animate-spin" size={17} /> Please wait</> : <>{mode === 'login' ? 'Sign in' : 'Create account'} <ArrowRight size={17} /></>}
                </button>
              </form>
              <p className="auth-switch">{mode === 'login' ? "New to TaskFlow? " : 'Already have an account? '}
                <button type="button" disabled={submitting} onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
                  {mode === 'login' ? 'Register' : 'Sign in'}</button></p>
              <div className="auth-divider"><span>or</span></div>
              <button type="button" className="experience-secondary auth-submit" onClick={() => { enterDemoMode(); navigate('/'); }}>Continue in Demo Mode <ArrowRight size={16} /></button>
            </div>
          </TiltCard3D>
        </section>
      </main>
    </div>
  );
}
export default AuthPage;

