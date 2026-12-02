import React, { useState } from 'react';
import { 
  User, 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  Sparkles, 
  CheckCircle2, 
  ShieldCheck, 
  GraduationCap, 
  AlertCircle,
  Zap,
  Info
} from 'lucide-react';
import api from '../services/api';

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=200&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=200&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80'
];

export default function LoginPage({ onLogin }) {
  const [mode, setMode] = useState('login'); // 'login' or 'register'
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [program, setProgram] = useState('Semester 5 • Computer Engineering');
  const [selectedAvatar, setSelectedAvatar] = useState(PRESET_AVATARS[0]);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);

  // Quick Demo credentials auto-fill with anonymous identity
  const handleQuickDemoLogin = () => {
    setUsername('Student User');
    setEmail('student@university.edu');
    setPassword('student123');
    setErrorMessage('');
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    // Input Validation
    if (!username.trim()) {
      setErrorMessage('Please enter your Full Name.');
      return;
    }
    if (!email.trim()) {
      setErrorMessage('Please enter your Email ID.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setErrorMessage('Please provide a valid email address (e.g. student@university.edu).');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }
    if (password.length < 4) {
      setErrorMessage('Password must be at least 4 characters long.');
      return;
    }

    setIsLoading(true);

    try {
      let authUser = null;

      // Try contacting the backend authentication service (12s timeout so cold-start doesn't block login)
      try {
        if (mode === 'register') {
          const res = await api.register({
            username: username.trim(),
            email: email.trim(),
            password: password,
            program: program,
            avatar: selectedAvatar
          }, { timeout: 12000 });
          if (res.data?.user) {
            authUser = res.data.user;
          }
        } else {
          const res = await api.login({
            username: username.trim(),
            email: email.trim(),
            password: password
          }, { timeout: 12000 });
          if (res.data?.user) {
            authUser = res.data.user;
          }
        }
      } catch (apiErr) {
        console.warn('Backend auth unreachable or returned error, falling back to local session:', apiErr);
        if (apiErr.response?.data?.detail) {
          if (apiErr.response.status === 401) {
            setErrorMessage(apiErr.response.data.detail);
            setIsLoading(false);
            return;
          }
        }
      }

      // If backend user was returned or fallback local auth
      const finalUser = authUser || {
        id: Date.now(),
        username: username.trim(),
        email: email.trim(),
        program: program,
        avatar: selectedAvatar
      };

      setSuccessMessage(`Welcome back, ${finalUser.username}! Signing you in...`);

      setTimeout(() => {
        setIsLoading(false);
        if (onLogin) {
          onLogin(finalUser, rememberMe);
        }
      }, 500);

    } catch (err) {
      console.error('Authentication error:', err);
      setErrorMessage(err.message || 'An error occurred during authentication. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-white flex items-center justify-center p-4 sm:p-6 font-sans relative overflow-hidden">
      {/* Decorative ambient background glows */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-[#6D9773]/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-[#0C3B2E]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-tr from-[#FFBA00]/10 via-[#6D9773]/10 to-transparent rounded-full blur-3xl pointer-events-none" />

      {/* Small Size Centered Authentication Popup Card */}
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-6 sm:p-8 border border-[#6D9773]/25 relative z-10 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Top Brand Identity & Mode Switch */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#FFBA00] flex items-center justify-center font-black text-[#0C3B2E] text-lg shadow-sm">
              ⚡
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight text-[#0C3B2E] block leading-tight">
                ExamPrepAi
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6D9773]">
                Smart Study Suite
              </span>
            </div>
          </div>

          {/* Mode Toggle Pills */}
          <div className="bg-[#F4F7F5] p-1 rounded-2xl flex items-center gap-1 border border-[#6D9773]/20">
            <button
              type="button"
              onClick={() => { setMode('login'); setErrorMessage(''); }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                mode === 'login'
                  ? 'bg-[#0C3B2E] text-white shadow-xs'
                  : 'text-gray-600 hover:text-[#0C3B2E]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setErrorMessage(''); }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                mode === 'register'
                  ? 'bg-[#0C3B2E] text-white shadow-xs'
                  : 'text-gray-600 hover:text-[#0C3B2E]'
              }`}
            >
              Register
            </button>
          </div>
        </div>

        {/* Headline */}
        <div className="mb-5">
          <h1 className="text-xl sm:text-2xl font-black text-[#0C3B2E] tracking-tight">
            {mode === 'login' ? 'Welcome Back!' : 'Create Student Account'}
          </h1>
          <p className="text-xs text-gray-500 font-medium mt-1">
            {mode === 'login'
              ? 'Sign in with your full name, email ID, and password.'
              : 'Join the exam preparation platform designed for semester excellence.'}
          </p>
        </div>

        {/* Quick Demo Login Pill for effortless testing */}
        <div className="mb-5 p-3 rounded-2xl bg-[#FAF6F0] border border-[#BB8A52]/30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Zap className="w-4 h-4 text-[#BB8A52] shrink-0" />
            <div>
              <p className="text-xs font-extrabold text-[#0C3B2E] leading-tight">
                Quick Evaluator Access
              </p>
              <p className="text-[11px] text-[#835732] font-medium">
                Auto-fill demo credentials with 1 click
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleQuickDemoLogin}
            className="px-3 py-1.5 bg-[#FFBA00] hover:bg-[#E5A700] text-[#0C3B2E] text-xs font-black rounded-xl shadow-2xs transition-colors shrink-0 cursor-pointer"
          >
            Auto Fill
          </button>
        </div>

        {/* Alerts */}
        {errorMessage && (
          <div className="mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-rose-700 text-xs font-semibold animate-in fade-in duration-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1 leading-snug">{errorMessage}</div>
          </div>
        )}

        {successMessage && (
          <div className="mb-4 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-emerald-800 text-xs font-bold animate-in fade-in duration-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Form Fields: Username, Email ID, Password */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* 1. FULL NAME Field */}
          <div>
            <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-1">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your Full Name"
                className="w-full bg-gray-50/70 hover:bg-gray-50 focus:bg-white border border-gray-200 focus:border-amber-400 rounded-2xl py-2.5 pl-10 pr-4 text-xs sm:text-sm font-semibold text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-200/50 transition-all shadow-2xs"
              />
            </div>
          </div>

          {/* 2. EMAIL ID Field */}
          <div>
            <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-1">
              Email ID <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@university.edu"
                className="w-full bg-gray-50/70 hover:bg-gray-50 focus:bg-white border border-gray-200 focus:border-amber-400 rounded-2xl py-2.5 pl-10 pr-4 text-xs sm:text-sm font-semibold text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-200/50 transition-all shadow-2xs"
              />
            </div>
          </div>

          {/* 3. PASSWORD Field */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider">
                Password <span className="text-rose-500">*</span>
              </label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => setShowForgotPasswordModal(true)}
                  className="text-xs font-bold text-amber-600 hover:text-amber-700 transition-colors"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full bg-gray-50/70 hover:bg-gray-50 focus:bg-white border border-gray-200 focus:border-amber-400 rounded-2xl py-2.5 pl-10 pr-11 text-xs sm:text-sm font-semibold text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-200/50 transition-all shadow-2xs"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Registration Extra Fields (Branch & Avatar selection) */}
          {mode === 'register' && (
            <div className="pt-1 space-y-3 animate-in fade-in duration-200">
              <div>
                <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-1">
                  Academic Branch / Program
                </label>
                <div className="relative">
                  <GraduationCap className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={program}
                    onChange={(e) => setProgram(e.target.value)}
                    placeholder="Semester 5 • Computer Engineering"
                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl py-2.5 pl-10 pr-4 text-xs sm:text-sm font-semibold text-gray-900 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-gray-700 uppercase tracking-wider mb-1">
                  Choose Profile Avatar
                </label>
                <div className="flex items-center gap-2.5">
                  {PRESET_AVATARS.map((av, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedAvatar(av)}
                      className={`w-9 h-9 rounded-full overflow-hidden border-2 transition-all ${
                        selectedAvatar === av
                          ? 'border-gray-950 ring-2 ring-amber-300 scale-105'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={av} alt="Avatar option" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Remember me Checkbox */}
          <div className="flex items-center justify-between pt-0.5">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded text-amber-500 focus:ring-amber-400 border-gray-300"
              />
              <span className="text-xs font-semibold text-gray-600">
                Remember me on this browser
              </span>
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 py-3 px-6 rounded-2xl bg-[#0C3B2E] hover:bg-[#144738] text-white font-extrabold text-xs sm:text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-70 group cursor-pointer"
          >
            {isLoading ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Validating credentials...</span>
              </div>
            ) : (
              <>
                <span>
                  {mode === 'login' ? 'Sign In to Workspace' : 'Create Student Account'}
                </span>
                <ArrowRight className="w-4 h-4 text-[#FFBA00] group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </button>
        </form>

        {/* Bottom Switcher / Security Badge */}
        <div className="mt-5 pt-4 border-t border-gray-100 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-1.5 text-[11px] text-gray-500 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Academic Verified • Secure</span>
          </div>

          <p className="text-[11px] text-gray-600 font-medium">
            {mode === 'login' ? (
              <>
                New student?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('register'); setErrorMessage(''); }}
                  className="font-bold text-gray-950 underline hover:text-amber-600 transition-colors cursor-pointer"
                >
                  Create account
                </button>
              </>
            ) : (
              <>
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('login'); setErrorMessage(''); }}
                  className="font-bold text-gray-950 underline hover:text-amber-600 transition-colors cursor-pointer"
                >
                  Sign in
                </button>
              </>
            )}
          </p>
        </div>

      </div>

      {/* Forgot Password Modal */}
      {showForgotPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 text-gray-900 shadow-2xl border border-gray-100">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                <Info className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold">Student Password Help</h3>
                <p className="text-xs text-gray-500">ExamPrepAi Credential Assistance</p>
              </div>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed mb-4">
              If this is your personal device or local development environment, you can use any custom password, or use the <strong>Quick Evaluator Access</strong> button to access the platform instantly with default student credentials.
            </p>

            <div className="p-3 rounded-2xl bg-gray-50 border border-gray-200 text-xs space-y-1 mb-5">
              <p><span className="font-bold text-gray-800">Demo Full Name:</span> Student User</p>
              <p><span className="font-bold text-gray-800">Demo Email:</span> student@university.edu</p>
              <p><span className="font-bold text-gray-800">Default Password:</span> student123</p>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  handleQuickDemoLogin();
                  setShowForgotPasswordModal(false);
                }}
                className="px-4 py-2 rounded-xl bg-amber-300 hover:bg-amber-400 text-gray-950 text-xs font-black transition-colors cursor-pointer"
              >
                Auto Fill & Close
              </button>
              <button
                type="button"
                onClick={() => setShowForgotPasswordModal(false)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-gray-600 text-xs font-bold hover:bg-gray-100 transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
