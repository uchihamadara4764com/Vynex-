import { UserProfile } from '../types';

export const SESSION_STORAGE_KEY = 'vynex_current_user';
export const LEGACY_SESSION_STORAGE_KEY = 'veloce_auth_user_v1';
export const SESSION_COOKIE_NAME = 'vynex_current_user';
export const SESSION_TOKEN_COOKIE_NAME = 'vynex_session_token';

// 365 days in seconds
const COOKIE_MAX_AGE_SECONDS = 365 * 24 * 60 * 60;

export interface PersistentSessionRecord {
  user: UserProfile;
  token: string;
  loggedInAt: number;
  lastActiveAt: number;
  /** null means session never expires automatically — cleared only on explicit Log Out */
  expiresAt: null;
}

function generateSessionToken(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `vx_${crypto.randomUUID().replace(/-/g, '')}`;
    }
  } catch {
    // fallback below
  }
  return `vx_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 14)}${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

function encodeCookiePayload(value: string): string {
  return encodeURIComponent(value);
}

function decodeCookiePayload(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function setLongLivedCookie(name: string, value: string): void {
  if (typeof document === 'undefined') return;
  try {
    const expiresDate = new Date(Date.now() + COOKIE_MAX_AGE_SECONDS * 1000).toUTCString();
    const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';
    const secureFlag = isHttps ? '; Secure' : '';
    document.cookie = `${name}=${encodeCookiePayload(value)}; expires=${expiresDate}; max-age=${COOKIE_MAX_AGE_SECONDS}; path=/; SameSite=Lax${secureFlag}`;
  } catch {
    // ignore cookie errors in restricted contexts
  }
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined' || !document.cookie) return null;
  try {
    const prefix = `${name}=`;
    const parts = document.cookie.split(';');
    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed.startsWith(prefix)) {
        return decodeCookiePayload(trimmed.slice(prefix.length));
      }
    }
  } catch {
    // ignore
  }
  return null;
}

function deleteCookie(name: string): void {
  if (typeof document === 'undefined') return;
  try {
    const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';
    const secureFlag = isHttps ? '; Secure' : '';
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0; path=/; SameSite=Lax${secureFlag}`;
  } catch {
    // ignore
  }
}

function isValidUserProfile(candidate: unknown): candidate is UserProfile {
  if (!candidate || typeof candidate !== 'object') return false;
  const u = candidate as Partial<UserProfile>;
  return typeof u.name === 'string' && u.name.trim().length > 0 && typeof u.handle === 'string';
}

function parseSessionRecord(raw: string | null): PersistentSessionRecord | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PersistentSessionRecord> & Partial<UserProfile>;
    // New format: { user, token, loggedInAt, lastActiveAt, expiresAt: null }
    if (parsed && isValidUserProfile(parsed.user)) {
      return {
        user: parsed.user,
        token: typeof parsed.token === 'string' && parsed.token ? parsed.token : generateSessionToken(),
        loggedInAt: typeof parsed.loggedInAt === 'number' ? parsed.loggedInAt : Date.now(),
        lastActiveAt: Date.now(),
        expiresAt: null,
      };
    }
    // Legacy format: raw UserProfile stored directly
    if (isValidUserProfile(parsed)) {
      return {
        user: parsed,
        token: generateSessionToken(),
        loggedInAt: Date.now(),
        lastActiveAt: Date.now(),
        expiresAt: null,
      };
    }
  } catch {
    // ignore invalid JSON
  }
  return null;
}

/**
 * Saves the active user session permanently in BOTH localStorage (`vynex_current_user`)
 * and a 365-day browser cookie so it survives page reloads, tab closes, browser restarts,
 * and Chrome Google account switching until the user explicitly clicks Log Out.
 */
export function savePersistentSession(
  user: UserProfile,
  existingMeta?: { token?: string; loggedInAt?: number }
): PersistentSessionRecord {
  const record: PersistentSessionRecord = {
    user,
    token: existingMeta?.token || generateSessionToken(),
    loggedInAt: existingMeta?.loggedInAt || Date.now(),
    lastActiveAt: Date.now(),
    expiresAt: null,
  };

  // 1. Primary localStorage key (`vynex_current_user`) + legacy mirror
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(record));
    localStorage.setItem(LEGACY_SESSION_STORAGE_KEY, JSON.stringify(user));
  } catch {
    // ignore quota errors
  }

  // 2. 365-day cookie mirror (strip oversized data-URL avatar only if needed to stay under 4KB cookie limit)
  const serializedFull = JSON.stringify(record);
  if (encodeCookiePayload(serializedFull).length <= 3800) {
    setLongLivedCookie(SESSION_COOKIE_NAME, serializedFull);
  } else {
    const compactRecord: PersistentSessionRecord = {
      ...record,
      user: {
        ...record.user,
        avatarUrl: record.user.avatarUrl?.startsWith('data:') ? undefined : record.user.avatarUrl,
      },
    };
    setLongLivedCookie(SESSION_COOKIE_NAME, JSON.stringify(compactRecord));
  }

  setLongLivedCookie(SESSION_TOKEN_COOKIE_NAME, record.token);

  return record;
}

/**
 * Restores the active session on startup from localStorage (`vynex_current_user`),
 * legacy localStorage (`veloce_auth_user_v1`), or the 365-day cookie fallback.
 * Refreshes both mirrors so persistence stays permanent until explicit Log Out.
 */
export function loadPersistentSession(): PersistentSessionRecord | null {
  let found: PersistentSessionRecord | null = null;

  try {
    found = parseSessionRecord(localStorage.getItem(SESSION_STORAGE_KEY));
  } catch {
    // ignore
  }

  if (!found) {
    try {
      found = parseSessionRecord(localStorage.getItem(LEGACY_SESSION_STORAGE_KEY));
    } catch {
      // ignore
    }
  }

  if (!found) {
    found = parseSessionRecord(readCookie(SESSION_COOKIE_NAME));
  }

  if (found) {
    // Sync & renew both localStorage and the 365-day cookie on every launch
    return savePersistentSession(found.user, {
      token: found.token,
      loggedInAt: found.loggedInAt,
    });
  }

  return null;
}

/**
 * Clears the saved session from localStorage and cookies.
 * ONLY call this when the user explicitly clicks the "Log Out" button.
 */
export function clearPersistentSession(): void {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    localStorage.removeItem(LEGACY_SESSION_STORAGE_KEY);
  } catch {
    // ignore
  }
  deleteCookie(SESSION_COOKIE_NAME);
  deleteCookie(SESSION_TOKEN_COOKIE_NAME);
}
