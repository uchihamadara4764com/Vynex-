import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Mail, UserPlus, X } from 'lucide-react';
import { AVATAR_GRADIENTS, IMG_COAST } from '../data/seed';
import { SavedGoogleAccount, StoredAccount, UserProfile } from '../types';
import { getInitials } from '../utils/format';
import { checkUsernameAvailability, normalizeUsername } from '../utils/username';
import { UsernameField } from './UsernameField';
import { VynexLogo } from './VynexLogo';

interface AuthScreenProps {
  storedAccounts: StoredAccount[];
  savedGoogleAccounts: SavedGoogleAccount[];
  takenHandles: string[];
  onAuthenticate: (
    profile: UserProfile,
    rememberAccount?: StoredAccount,
    rememberGoogle?: SavedGoogleAccount
  ) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  storedAccounts,
  savedGoogleAccounts,
  takenHandles,
  onAuthenticate,
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [handle, setHandle] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  // Google/Gmail custom onboarding & saved accounts picker
  const [googlePickerOpen, setGooglePickerOpen] = useState(false);
  const [showCustomGoogleForm, setShowCustomGoogleForm] = useState(false);
  const [customGmail, setCustomGmail] = useState('');
  const [customGoogleName, setCustomGoogleName] = useState('');
  const [customGoogleHandle, setCustomGoogleHandle] = useState('');
  const [googleError, setGoogleError] = useState('');

  const signupHandleStatus = useMemo(
    () => checkUsernameAvailability(handle, takenHandles),
    [handle, takenHandles]
  );

  const googleHandleStatus = useMemo(
    () => checkUsernameAvailability(customGoogleHandle, takenHandles),
    [customGoogleHandle, takenHandles]
  );

  const pickGradient = (seed: string) => {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) hash = seed.charCodeAt(i) + ((hash << 5) - hash);
    return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
  };

  const makeHandle = (rawName: string, rawEmail: string) => {
    const base = normalizeUsername(rawName || rawEmail.split('@')[0] || 'creator');
    return `@${base || 'creator'}`;
  };

  const completeAuth = (
    name: string,
    userHandle: string,
    userEmail: string,
    authProvider: 'google' | 'email' | 'guest',
    remember?: StoredAccount,
    rememberGoogle?: SavedGoogleAccount
  ) => {
    const cleanName = name.trim() || 'Guest Creator';
    const cleanHandle = userHandle.startsWith('@') ? userHandle : `@${userHandle}`;
    const gradient = rememberGoogle?.avatarGradient || pickGradient(userEmail || cleanName);
    const profile: UserProfile = {
      id: 'me',
      name: cleanName,
      handle: cleanHandle,
      email: userEmail.trim(),
      initials: getInitials(cleanName),
      avatarGradient: gradient,
      bio:
        authProvider === 'guest'
          ? 'Exploring videos, Shorts, live sessions, and photography on Vynex.'
          : 'Creator & visual storyteller on Vynex.',
      location: 'San Francisco, CA',
      website: '',
      baseFollowers: 14280,
      baseFollowing: 184,
      authProvider,
    };
    onAuthenticate(profile, remember, rememberGoogle);
  };

  const handleOpenGoogleModal = () => {
    setGoogleError('');
    setShowCustomGoogleForm(savedGoogleAccounts.length === 0);
    setGooglePickerOpen(true);
  };

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }

    if (mode === 'signup') {
      if (!fullName.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (signupHandleStatus.state !== 'available') {
        setError('Please choose an available @username.');
        return;
      }
      const cleanHandle = `@${signupHandleStatus.normalized}`;

      const newAccount: StoredAccount = {
        name: fullName.trim(),
        handle: cleanHandle,
        email: cleanEmail,
        password,
        initials: getInitials(fullName.trim()),
        avatarGradient: pickGradient(cleanEmail),
      };
      completeAuth(newAccount.name, newAccount.handle, newAccount.email, 'email', newAccount);
    } else {
      const existing = storedAccounts.find((a) => a.email.toLowerCase() === cleanEmail);
      if (existing && existing.password !== password) {
        setError('Incorrect password for that account.');
        return;
      }
      if (existing) {
        completeAuth(existing.name, existing.handle, existing.email, 'email');
      } else {
        const derivedName = cleanEmail
          .split('@')[0]
          .replace(/[._-]/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase());
        const generatedHandle = makeHandle(derivedName, cleanEmail);
        completeAuth(derivedName, generatedHandle, cleanEmail, 'email', {
          name: derivedName,
          handle: generatedHandle,
          email: cleanEmail,
          password,
          initials: getInitials(derivedName),
          avatarGradient: pickGradient(cleanEmail),
        });
      }
    }
  };

  const handleQuickGoogleLogin = (acct: SavedGoogleAccount) => {
    const refreshed: SavedGoogleAccount = { ...acct, lastUsedAt: Date.now() };
    completeAuth(acct.name, acct.handle, acct.email, 'google', undefined, refreshed);
    setGooglePickerOpen(false);
  };

  const handleCustomGoogleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGoogleError('');
    const mail = customGmail.trim().toLowerCase();
    if (!mail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
      setGoogleError('Enter a valid Gmail address (e.g. yourname@gmail.com).');
      return;
    }
    if (!customGoogleName.trim()) {
      setGoogleError('Enter your full name.');
      return;
    }
    if (googleHandleStatus.state !== 'available') {
      setGoogleError('Choose an available @username to continue.');
      return;
    }
    const cleanName = customGoogleName.trim();
    const cleanHandle = `@${googleHandleStatus.normalized}`;
    const savedAcct: SavedGoogleAccount = {
      name: cleanName,
      handle: cleanHandle,
      email: mail,
      initials: getInitials(cleanName),
      avatarGradient: pickGradient(mail),
      lastUsedAt: Date.now(),
    };
    completeAuth(cleanName, cleanHandle, mail, 'google', undefined, savedAcct);
    setGooglePickerOpen(false);
  };

  const handleGuest = () => {
    completeAuth('Guest Creator', '@guestcreator', 'guest@vynex.local', 'guest');
  };

  const signupDisabled = mode === 'signup' && signupHandleStatus.state !== 'available';

  return (
    <div className="min-h-screen w-full bg-[#0a0a0d] text-zinc-100 flex flex-col lg:flex-row overflow-hidden">
      {/* Left Cinematic Visual Panel (Desktop) */}
      <div className="hidden lg:flex lg:w-[48%] relative overflow-hidden bg-[#101015] p-12 flex-col justify-between">
        <img
          src={IMG_COAST}
          alt="Coastal highway twilight"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0d] via-[#0a0a0d]/45 to-[#0a0a0d]/55" />

        <div className="relative z-10 flex items-center gap-3">
          <VynexLogo size={42} glow={false} />
          <span className="font-display text-2xl font-bold tracking-tight text-white">
            Vynex
          </span>
        </div>

        <div className="relative z-10 max-w-md space-y-4">
          <h1 className="font-display text-4xl font-bold text-white leading-[1.12] tracking-tight">
            Long-form cinema, vertical reels, and live moments in one room.
          </h1>
          <p className="text-[15px] text-zinc-300 leading-relaxed">
            Follow creators, share stories, go live from any device, chat in real time, and track your channel growth inside Vynex Studio.
          </p>
        </div>

        <div className="relative z-10 text-xs text-zinc-400">
          Video · Shorts & Reels · Stories · Live Streams · Vynex Studio
        </div>
      </div>

      {/* Right Authentication Form Panel */}
      <div className="flex-1 flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[420px] space-y-6 animate-fade-slide-up">
          {/* Mobile Brand Mark */}
          <div className="lg:hidden flex items-center justify-center gap-3 mb-2">
            <VynexLogo size={40} glow />
            <span className="font-display text-2xl font-bold tracking-tight text-white">
              Vynex
            </span>
          </div>

          <div className="text-center lg:text-left">
            <h2 className="font-display text-2xl font-bold text-white">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="mt-1.5 text-sm text-zinc-400">
              {mode === 'login'
                ? 'Sign in to access your feed, stories, saved library, and chats.'
                : 'Claim your unique @username to start uploading and going live.'}
            </p>
          </div>

          {/* 1. Continue with Google / Gmail */}
          <button
            type="button"
            onClick={handleOpenGoogleModal}
            className="w-full h-11 rounded-xl bg-white hover:bg-zinc-100 text-[#111114] text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors shadow-sm"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.49 12.27c0-.85-.07-1.68-.22-2.47H12v4.67h6.45c-.28 1.5-1.12 2.77-2.38 3.62v3h3.85c2.25-2.08 3.57-5.14 3.57-8.82z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.85-3c-1.07.72-2.44 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.28v3.1C3.26 21.3 7.31 24 12 24z" />
              <path fill="#FBBC05" d="M5.25 14.27A7.2 7.2 0 0 1 4.87 12c0-.79.14-1.56.38-2.27v-3.1H1.28A11.96 11.96 0 0 0 0 12c0 1.94.46 3.77 1.28 5.37l3.97-3.1z" />
              <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0 7.31 0 3.26 2.7 1.28 6.63l3.97 3.1C6.2 6.88 8.86 4.76 12 4.76z" />
            </svg>
            Continue with Google / Gmail
          </button>

          {/* Divider */}
          <div className="flex items-center gap-3 text-xs text-zinc-500">
            <div className="flex-1 h-px bg-white/[0.08]" />
            <span>or use email</span>
            <div className="flex-1 h-px bg-white/[0.08]" />
          </div>

          {/* 2. Email & Password Tabs */}
          <div className="rounded-2xl bg-[#121217] border border-white/[0.08] p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-2 p-1 rounded-xl bg-[#0c0c10] border border-white/[0.06]">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`h-9 rounded-lg text-xs font-semibold transition-colors ${
                  mode === 'login' ? 'bg-white/[0.12] text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError('');
                }}
                className={`h-9 rounded-lg text-xs font-semibold transition-colors ${
                  mode === 'signup' ? 'bg-white/[0.12] text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-3">
              {mode === 'signup' && (
                <>
                  <div>
                    <label htmlFor="auth-name" className="block text-[11px] font-medium text-zinc-400 mb-1">
                      Full Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full h-10 px-3 rounded-xl bg-[#191921] border border-white/[0.09] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30"
                    />
                  </div>
                  <UsernameField
                    id="auth-handle"
                    value={handle}
                    onChange={setHandle}
                    takenHandles={takenHandles}
                    placeholder="choose_username"
                  />
                </>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-[11px] font-medium text-zinc-400 mb-1">
                  Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#191921] border border-white/[0.09] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-pass" className="block text-[11px] font-medium text-zinc-400 mb-1">
                  Password
                </label>
                <input
                  id="auth-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full h-10 px-3 rounded-xl bg-[#191921] border border-white/[0.09] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30"
                />
              </div>

              {error && <p className="text-xs text-[#ff6b6b] font-medium">{error}</p>}

              <button
                type="submit"
                disabled={signupDisabled}
                className="w-full h-10 rounded-xl bg-[#ff4747] hover:bg-[#e63b3b] disabled:bg-zinc-800 disabled:text-zinc-500 text-sm font-semibold text-white flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>{mode === 'login' ? 'Log In' : 'Create Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* 3. Continue as Guest */}
          <button
            type="button"
            onClick={handleGuest}
            className="w-full h-10 rounded-xl bg-transparent hover:bg-white/[0.06] border border-white/[0.1] text-sm font-medium text-zinc-300 hover:text-white transition-colors"
          >
            Continue as Guest
          </button>
        </div>
      </div>

      {/* Google / Gmail Sign-In Modal (Saved User Accounts + Custom Onboarding with Live @username check) */}
      {googlePickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setGooglePickerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Sign in with Google"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-[#16161e] border border-white/[0.12] shadow-2xl overflow-hidden animate-modal-in"
          >
            <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.49 12.27c0-.85-.07-1.68-.22-2.47H12v4.67h6.45c-.28 1.5-1.12 2.77-2.38 3.62v3h3.85c2.25-2.08 3.57-5.14 3.57-8.82z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.85-3c-1.07.72-2.44 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.28v3.1C3.26 21.3 7.31 24 12 24z" />
                  <path fill="#FBBC05" d="M5.25 14.27A7.2 7.2 0 0 1 4.87 12c0-.79.14-1.56.38-2.27v-3.1H1.28A11.96 11.96 0 0 0 0 12c0 1.94.46 3.77 1.28 5.37l3.97-3.1z" />
                  <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0 7.31 0 3.26 2.7 1.28 6.63l3.97 3.1C6.2 6.88 8.86 4.76 12 4.76z" />
                </svg>
                <div>
                  <h3 className="font-display text-sm font-semibold text-white">
                    {showCustomGoogleForm ? 'Sign in with Gmail' : 'Choose an account'}
                  </h3>
                  <p className="text-[11px] text-zinc-400">to continue to Vynex</p>
                </div>
              </div>
              <button
                onClick={() => setGooglePickerOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.08]"
                aria-label="Close Google sign-in"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Saved user accounts (only shown once the user has signed in with Gmail at least once) */}
            {!showCustomGoogleForm && savedGoogleAccounts.length > 0 && (
              <div className="p-2 divide-y divide-white/[0.06]">
                {savedGoogleAccounts.map((acct) => (
                  <button
                    key={acct.email}
                    onClick={() => handleQuickGoogleLogin(acct)}
                    className="w-full px-3 py-3 flex items-center gap-3 rounded-xl hover:bg-white/[0.06] text-left transition-colors"
                  >
                    <span
                      className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold text-white shrink-0"
                      style={{ background: acct.avatarGradient }}
                    >
                      {acct.initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-white truncate">{acct.name}</p>
                      <p className="text-xs text-zinc-400 truncate">
                        {acct.email} · {acct.handle}
                      </p>
                    </div>
                    <Check className="w-4 h-4 text-zinc-400" />
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setShowCustomGoogleForm(true)}
                  className="w-full px-3 py-3 flex items-center gap-3 rounded-xl hover:bg-white/[0.06] text-left text-sm font-medium text-zinc-200 transition-colors"
                >
                  <span className="w-9 h-9 rounded-full bg-white/[0.08] flex items-center justify-center shrink-0">
                    <UserPlus className="w-4 h-4 text-zinc-300" />
                  </span>
                  Use another account
                </button>
              </div>
            )}

            {/* Custom Gmail Onboarding Form */}
            {showCustomGoogleForm && (
              <form onSubmit={handleCustomGoogleSubmit} className="p-5 space-y-3.5">
                <div>
                  <label htmlFor="gmail-email" className="block text-[11px] font-medium text-zinc-400 mb-1">
                    Gmail address
                  </label>
                  <input
                    id="gmail-email"
                    type="email"
                    autoFocus
                    value={customGmail}
                    onChange={(e) => setCustomGmail(e.target.value)}
                    placeholder="yourname@gmail.com"
                    className="w-full h-10 px-3 rounded-xl bg-[#1f1f29] border border-white/[0.1] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="gmail-name" className="block text-[11px] font-medium text-zinc-400 mb-1">
                    Full Name
                  </label>
                  <input
                    id="gmail-name"
                    type="text"
                    value={customGoogleName}
                    onChange={(e) => setCustomGoogleName(e.target.value)}
                    placeholder="Your display name"
                    className="w-full h-10 px-3 rounded-xl bg-[#1f1f29] border border-white/[0.1] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30"
                    required
                  />
                </div>

                <UsernameField
                  id="gmail-handle"
                  value={customGoogleHandle}
                  onChange={setCustomGoogleHandle}
                  takenHandles={takenHandles}
                  placeholder="desired_username"
                />

                {googleError && <p className="text-xs text-[#ff6b6b]">{googleError}</p>}

                <div className="flex items-center justify-end gap-2 pt-1">
                  {savedGoogleAccounts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowCustomGoogleForm(false)}
                      className="px-3.5 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-white"
                    >
                      Back
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={googleHandleStatus.state !== 'available'}
                    className="flex-1 h-10 rounded-xl bg-white hover:bg-zinc-200 disabled:bg-zinc-700 disabled:text-zinc-400 text-[#0a0a0d] text-xs font-semibold transition-colors"
                  >
                    Continue with Gmail
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
