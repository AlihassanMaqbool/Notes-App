import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, ArrowRight, Eye, EyeOff, Loader2, Sparkles } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import gsap from 'gsap';

const Auth: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  
  const { user, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  
  const containerRef = useRef<HTMLDivElement>(null);
  const orb1Ref = useRef<HTMLDivElement>(null);
  const orb2Ref = useRef<HTMLDivElement>(null);

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/';
      navigate(from, { replace: true });
    }
  }, [user, navigate, location]);

  // Orb animation
  useEffect(() => {
    if (!orb1Ref.current || !orb2Ref.current) return;

    const tl1 = gsap.timeline({ repeat: -1, yoyo: true });
    tl1.to(orb1Ref.current, {
      x: 100,
      y: -50,
      scale: 1.2,
      duration: 8,
      ease: 'sine.inOut',
    });

    const tl2 = gsap.timeline({ repeat: -1, yoyo: true });
    tl2.to(orb2Ref.current, {
      x: -80,
      y: 60,
      scale: 0.8,
      duration: 10,
      ease: 'sine.inOut',
    });

    return () => {
      tl1.kill();
      tl2.kill();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !password) {
      toast({
        title: 'Validation Error',
        description: 'Please fill in all fields',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);

    try {
      const { error } = isLogin 
        ? await signIn(email, password)
        : await signUp(email, password);

      if (error) {
        toast({
          title: isLogin ? 'Login Failed' : 'Signup Failed',
          description: error.message || 'Something went wrong',
          variant: 'destructive',
        });
      } else {
        toast({
          title: isLogin ? 'Welcome Back!' : 'Account Created!',
          description: isLogin ? 'Successfully logged in.' : 'Please check your email to verify your account.',
          variant: 'default',
        });
        // Navigation happens automatically via useEffect
      }
    } catch (error) {
      console.error('Auth error:', error);
      toast({
        title: 'Error',
        description: 'An unexpected error occurred',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const cardVariants = {
    hidden: { 
      opacity: 0, 
      rotateX: 15,
      scale: 0.8,
      y: 50,
    },
    visible: { 
      opacity: 1, 
      rotateX: 0,
      scale: 1,
      y: 0,
      transition: {
        duration: 1,
        ease: [0.16, 1, 0.3, 1] as const,
      },
    },
  };

  const formItemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: {
        delay: 0.5 + i * 0.1,
        duration: 0.6,
        ease: [0.16, 1, 0.3, 1] as const,
      },
    }),
  };

  return (
    <div 
      ref={containerRef}
      className="min-h-screen w-full relative overflow-hidden bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center p-4"
    >
      {/* Animated Background Orbs */}
      <div
        ref={orb1Ref}
        className="absolute w-[500px] h-[500px] rounded-full opacity-30 blur-[100px]"
        style={{ background: 'radial-gradient(circle, #5B4FFF 0%, transparent 70%)' }}
      />
      <div
        ref={orb2Ref}
        className="absolute w-[400px] h-[400px] rounded-full opacity-25 blur-[80px]"
        style={{ background: 'radial-gradient(circle, #D6FF53 0%, transparent 70%)' }}
      />

      {/* Grain Texture Overlay */}
      <div 
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
        }}
      />

      {/* Main Card */}
      <motion.div
        variants={cardVariants}
        initial="hidden"
        animate="visible"
        className="relative w-full max-w-md z-10"
        style={{ perspective: '1000px' }}
      >
        <div className="bg-white/5 backdrop-blur-xl rounded-3xl border border-white/10 shadow-2xl shadow-black/30 overflow-hidden">
          {/* Header */}
          <div className="p-8 pb-6 text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.3, duration: 0.5, ease: [0.16, 1, 0.3, 1] as const }}
              className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-[#D6FF53] to-[#5B4FFF] mb-6"
            >
              <Sparkles className="w-8 h-8 text-white" />
            </motion.div>
            
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.6 }}
              className="text-3xl font-bold text-white mb-2"
            >
              {isLogin ? 'Welcome Back' : 'Create Account'}
            </motion.h1>
            
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.6 }}
              className="text-white/60 text-sm"
            >
              {isLogin ? 'Sign in to access your notes' : 'Start organizing your thoughts'}
            </motion.p>
          </div>

          {/* Tab Switcher */}
          <div className="px-8 pb-6">
            <div className="flex bg-white/10 rounded-xl p-1">
              <button
                onClick={() => setIsLogin(true)}
                className={`flex-1 py-3 px-4 rounded-lg text-sm font-medium transition-all duration-300 ${
                  isLogin 
                    ? 'bg-white text-gray-900 shadow-lg' 
                    : 'text-white/70 hover:text-white'
                }`}
              >
                Log In
              </button>
              <button
                onClick={() => setIsLogin(false)}
                className={`flex-1 py-3 px-4 rounded-lg text-sm font-medium transition-all duration-300 ${
                  !isLogin 
                    ? 'bg-white text-gray-900 shadow-lg' 
                    : 'text-white/70 hover:text-white'
                }`}
              >
                Sign Up
              </button>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="px-8 pb-8">
            <div className="space-y-5">
              {/* Email Field */}
              <motion.div
                custom={0}
                variants={formItemVariants}
                initial="hidden"
                animate="visible"
              >
                <label className="block text-white/80 text-sm font-medium mb-2">
                  Email Address
                </label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40 group-focus-within:text-[#D6FF53] transition-colors" />
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onFocus={() => setFocusedField('email')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="you@example.com"
                    className={`w-full pl-12 pr-4 py-4 bg-white/5 border-0 rounded-xl text-white placeholder:text-white/30 focus:ring-2 focus:ring-[#D6FF53]/50 transition-all duration-300 ${
                      focusedField === 'email' ? 'ring-2 ring-[#D6FF53]/30' : ''
                    }`}
                  />
                  <motion.div
                    className="absolute bottom-0 left-0 h-0.5 bg-gradient-to-r from-[#D6FF53] to-[#5B4FFF]"
                    initial={{ width: '0%' }}
                    animate={{ width: focusedField === 'email' ? '100%' : '0%' }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
              </motion.div>

              {/* Password Field */}
              <motion.div
                custom={1}
                variants={formItemVariants}
                initial="hidden"
                animate="visible"
              >
                <label className="block text-white/80 text-sm font-medium mb-2">
                  Password
                </label>
                <div className="relative group">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40 group-focus-within:text-[#D6FF53] transition-colors" />
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="••••••••"
                    className={`w-full pl-12 pr-12 py-4 bg-white/5 border-0 rounded-xl text-white placeholder:text-white/30 focus:ring-2 focus:ring-[#D6FF53]/50 transition-all duration-300 ${
                      focusedField === 'password' ? 'ring-2 ring-[#D6FF53]/30' : ''
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                  <motion.div
                    className="absolute bottom-0 left-0 h-0.5 bg-gradient-to-r from-[#D6FF53] to-[#5B4FFF]"
                    initial={{ width: '0%' }}
                    animate={{ width: focusedField === 'password' ? '100%' : '0%' }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
              </motion.div>

              {/* Submit Button */}
              <motion.div
                custom={2}
                variants={formItemVariants}
                initial="hidden"
                animate="visible"
              >
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-gradient-to-r from-[#D6FF53] to-[#5B4FFF] text-gray-900 font-semibold rounded-xl hover:opacity-90 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed group overflow-hidden relative"
                >
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    {loading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        {isLogin ? 'Log In' : 'Create Account'}
                        <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                  </span>
                  <motion.div
                    className="absolute inset-0 bg-white"
                    initial={{ x: '-100%' }}
                    whileHover={{ x: '100%' }}
                    transition={{ duration: 0.5 }}
                    style={{ opacity: 0.2 }}
                  />
                </Button>
              </motion.div>
            </div>

            {/* Divider */}
            <motion.div
              custom={3}
              variants={formItemVariants}
              initial="hidden"
              animate="visible"
              className="flex items-center gap-4 my-6"
            >
              <div className="flex-1 h-px bg-white/10" />
              <span className="text-white/40 text-sm">or</span>
              <div className="flex-1 h-px bg-white/10" />
            </motion.div>

            {/* Demo Account */}
            <motion.div
              custom={4}
              variants={formItemVariants}
              initial="hidden"
              animate="visible"
            >
              <div className="text-center text-white/50 text-sm">
                <p>Try with demo account:</p>
                <p className="mt-1">
                  <span className="text-[#D6FF53]">demo@notes.com</span> / <span className="text-[#5B4FFF]">password</span>
                </p>
              </div>
            </motion.div>
          </form>
        </div>
      </motion.div>

      {/* Footer */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1, duration: 0.6 }}
        className="absolute bottom-6 text-white/30 text-xs text-center"
      >
        Notes App — Built with React & Supabase
      </motion.p>
    </div>
  );
};

export default Auth;
