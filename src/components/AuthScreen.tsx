import React, { useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { ArrowRight, Loader2, Mail } from 'lucide-react';
import { AVATAR_GRADIENTS, IMG_COAST } from '../data/seed';
import { auth, googleProvider } from '../lib/firebase';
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

function mapFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  if (code === 'auth/popup-closed-by-user') return 'Google sign-in popup was closed.';
  if (code === 'auth/popup-blocked') {
    return 'Popup was blocked by the browser. Please allow popups and try again.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
    return 'Incorrect email or password.';
  }
  if (code === 'auth/user-not-found') return 'No account found with that email.';
  if (code === 'auth/email-already-in-use') return 'An account already exists for that email.';
  if (code === 'auth/weak-password') return 'Password must be at least 6 characters.';
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is not enabled yet in Firebase Console. Use Google sign-in or enable Email/Password under Authentication → Sign-in method.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  if (err instanceof Error && err.message) return err.message;
  return 'Authentication failed. Please try again.';
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  takenHandles,
  onAuthenticate,
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [handle, setHandle] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loadingProvider, setLoadingProvider] = useState<'google' | 'email' | null>(null);

  const signupHandleStatus = useMemo(
    () => checkUsernameAvailability(handle, takenHandles),
    [handle, takenHandles]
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
    uid?: string,
    avatarUrl?: string,
    rememberGoogle?: SavedGoogleAccount
  ) => {
    const cleanName = name.trim() || 'Guest Creator';
    const cleanHandle = userHandle.startsWith('@') ? userHandle : `@${userHandle}`;
    const gradient = rememberGoogle?.avatarGradient || pickGradient(uid || userEmail || cleanName);
    const profile: UserProfile = {
      id: 'me',
      uid,
      name: cleanName,
      handle: cleanHandle,
      email: userEmail.trim(),
      initials: getInitials(cleanName),
      avatarGradient: gradient,
      avatarUrl: avatarUrl || undefined,
      bio:
        authProvider === 'guest'
          ? 'Exploring videos, Shorts, and live sessions on Vynex.'
          : 'Creator & visual storyteller on Vynex.',
      location: '',
      website: '',
      baseFollowers: 0,
      baseFollowing: 0,
      authProvider,
    };
    onAuthenticate(profile, undefined, rememberGoogle);
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setInfo('');
    setLoadingProvider('google');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;
      const displayName =
        user.displayName?.trim() ||
        (user.email?.split('@')[0] || 'Vynex Creator').replace(/[._-]/g, ' ');
      const userEmail = user.email || '';
      const generatedHandle = makeHandle(displayName, userEmail);
      const savedAcct: SavedGoogleAccount = {
        name: displayName,
        handle: generatedHandle,
        email: userEmail,
        initials: getInitials(displayName),
        avatarGradient: pickGradient(user.uid),
        lastUsedAt: Date.now(),
      };
      completeAuth(
        displayName,
        generatedHandle,
        userEmail,
        'google',
        user.uid,
        user.photoURL || undefined,
        savedAcct
      );
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoadingProvider('email');
    try {
      if (mode === 'signup') {
        if (!fullName.trim()) {
          setError('Please enter your full name.');
          setLoadingProvider(null);
          return;
        }
        if (signupHandleStatus.state !== 'available') {
          setError('Please choose an available @username.');
          setLoadingProvider(null);
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: fullName.trim() });
        try {
          await sendEmailVerification(cred.user);
          setInfo('Verification email sent.');
        } catch {
          // non-fatal
        }
        const cleanHandle = `@${signupHandleStatus.normalized}`;
        completeAuth(fullName.trim(), cleanHandle, cleanEmail, 'email', cred.user.uid);
      } else {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        const derivedName =
          cred.user.displayName?.trim() ||
          cleanEmail
            .split('@')[0]
            .replace(/[._-]/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase());
        const generatedHandle = makeHandle(derivedName, cleanEmail);
        completeAuth(
          derivedName,
          generatedHandle,
          cleanEmail,
          'email',
          cred.user.uid,
          cred.user.photoURL || undefined
        );
      }
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleGuest = () => {
    completeAuth('Guest Creator', '@guestcreator', 'guest@vynex.local', 'guest');
  };

  const signupDisabled = mode === 'signup' && signupHandleStatus.state !== 'available';
  const busy = loadingProvider !== null;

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
            Upload videos and Shorts to the global feed, subscribe to creators, chat in real time, and sync your channel across every device.
          </p>
        </div>

        <div className="relative z-10 text-xs text-zinc-400">
          Video · Shorts · Live Streams · Real-Time Chat · Vynex Studio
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
                ? 'Sign in with Google or email to sync your feed, subscriptions, and chats.'
                : 'Claim your unique @username to start uploading and going live.'}
            </p>
          </div>

          {/* 1. Real Firebase Google Sign-In */}
          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleSignIn}
            className="w-full h-11 rounded-xl bg-white hover:bg-zinc-100 disabled:opacity-70 text-[#111114] text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors shadow-sm"
          >
            {loadingProvider === 'google' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.49 12.27c0-.85-.07-1.68-.22-2.47H12v4.67h6.45c-.28 1.5-1.12 2.77-2.38 3.62v3h3.85c2.25-2.08 3.57-5.14 3.57-8.82z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.85-3c-1.07.72-2.44 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.28v3.1C3.26 21.3 7.31 24 12 24z" />
                <path fill="#FBBC05" d="M5.25 14.27A7.2 7.2 0 0 1 4.87 12c0-.79.14-1.56.38-2.27v-3.1H1.28A11.96 11.96 0 0 0 0 12c0 1.94.46 3.77 1.28 5.37l3.97-3.1z" />
                <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0 7.31 0 3.26 2.7 1.28 6.63l3.97 3.1C6.2 6.88 8.86 4.76 12 4.76z" />
              </svg>
            )}
            <span>{loadingProvider === 'google' ? 'Signing in...' : 'Continue with Google'}</span>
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
                  setInfo('');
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
                  setInfo('');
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
                  placeholder="Enter password (min 6 chars)"
                  className="w-full h-10 px-3 rounded-xl bg-[#191921] border border-white/[0.09] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30"
                />
              </div>

              {error && <p className="text-xs text-[#ff6b6b] font-medium leading-relaxed">{error}</p>}
              {info && <p className="text-xs text-emerald-400 font-medium">{info}</p>}

              <button
                type="submit"
                disabled={signupDisabled || busy}
                className="w-full h-10 rounded-xl bg-[#ff4747] hover:bg-[#e63b3b] disabled:bg-zinc-800 disabled:text-zinc-500 text-sm font-semibold text-white flex items-center justify-center gap-1.5 transition-colors"
              >
                {loadingProvider === 'email' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>{mode === 'login' ? 'Log In' : 'Create Account'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* 3. Continue as Guest */}
          <button
            type="button"
            disabled={busy}
            onClick={handleGuest}
            className="w-full h-10 rounded-xl bg-transparent hover:bg-white/[0.06] border border-white/[0.1] text-sm font-medium text-zinc-300 hover:text-white transition-colors"
          >
            Continue as Guest
          </button>
        </div>
      </div>
    </div>
  );
};
