/**
 * Shared Westrel Account Auth Helper (Supabase Auth)
 * Uses a shared `.westrel.tech` cookie domain with `SameSite=Lax; Secure`
 * so a single Westrel account works seamlessly across `westrel.tech` / CarryOn
 * and `hiddenroles.westrel.tech`.
 */

const RAW_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://hcivshufwinknrntinzx.supabase.co';
const SUPABASE_URL = RAW_URL.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

const SESSION_COOKIE = 'westrel_auth_session';
const LOCAL_KEY = 'westrel_supabase_session';
export const AUTH_CHANGE_EVENT = 'westrel_auth_change';

function getCookieDomainAttr() {
  if (typeof window === 'undefined') return '';
  const host = window.location.hostname;
  if (host === 'westrel.tech' || host.endsWith('.westrel.tech')) {
    return '; Domain=.westrel.tech; Secure';
  }
  return '';
}

function writeSharedCookie(session) {
  if (typeof document === 'undefined') return;
  try {
    const encoded = encodeURIComponent(
      JSON.stringify({
        access_token: session.access_token,
        refresh_token: session.refresh_token || null,
        expires_at: session.expires_at || null,
        user: session.user,
      })
    );
    const maxAge = 60 * 60 * 24 * 30; // 30 days
    document.cookie = `${SESSION_COOKIE}=${encoded}; Path=/; Max-Age=${maxAge}; SameSite=Lax${getCookieDomainAttr()}`;
  } catch {
    // Ignore cookie errors if payload exceeds browser limit
  }
}

function readSharedCookie() {
  if (typeof document === 'undefined') return null;
  try {
    const match = document.cookie
      .split('; ')
      .find((row) => row.startsWith(`${SESSION_COOKIE}=`));
    if (!match) return null;
    const raw = decodeURIComponent(match.slice(SESSION_COOKIE.length + 1));
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function clearSharedCookie() {
  if (typeof document === 'undefined') return;
  document.cookie = `${SESSION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${getCookieDomainAttr()}`;
}

export function isAuthConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export function getStoredSession() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Fall back to shared cookie
  }
  return readSharedCookie();
}

export function saveSession(session) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors
  }
  writeSharedCookie(session);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(AUTH_CHANGE_EVENT, { detail: session }));
  }
}

export function isSignedInSession(session) {
  return Boolean(session?.access_token && session?.user?.email);
}

export function clearSession() {
  try {
    localStorage.removeItem(LOCAL_KEY);
    localStorage.removeItem('hiddenroles_demo_access');
    localStorage.removeItem('hiddenroles_elite_demo_access');
  } catch {
    // Ignore storage errors
  }
  clearSharedCookie();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(AUTH_CHANGE_EVENT, { detail: null }));
  }
}

export async function sendEmailOtp(email) {
  if (!isAuthConfigured()) {
    throw new Error('Auth is not configured in this environment yet.');
  }
  const res = await fetch(`${SUPABASE_URL}/auth/v1/otp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
    },
    body: JSON.stringify({
      email: email.trim(),
      create_user: true,
    }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.msg || data.message || 'Could not send verification code.');
  }
  return true;
}

export async function verifyEmailOtp(email, code) {
  if (!isAuthConfigured()) {
    throw new Error('Auth is not configured in this environment yet.');
  }
  const cleanCode = String(code || '').replace(/\s+/g, '');
  if (!/^\d{6,8}$/.test(cleanCode)) {
    throw new Error('Enter the 6-digit verification code from your email.');
  }

  const res = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
    },
    body: JSON.stringify({
      email: email.trim(),
      token: cleanCode,
      type: 'email',
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.access_token) {
    throw new Error(data.msg || data.message || 'Invalid or expired code.');
  }

  const session = {
    access_token: data.access_token,
    refresh_token: data.refresh_token || null,
    expires_at: data.expires_at || null,
    user: {
      id: data.user?.id,
      email: data.user?.email || email.trim(),
    },
  };
  saveSession(session);
  return session;
}

export async function signOut() {
  const session = getStoredSession();
  if (session?.access_token && SUPABASE_ANON_KEY) {
    await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${session.access_token}`,
      },
    }).catch(() => {});
  }
  clearSession();
}

/** Check user's entitlement from `public.user_entitlements` for a given product. */
export async function fetchEntitlement(session, product = 'hiddenroles') {
  if (!session?.access_token || !session?.user?.id || !isAuthConfigured()) {
    return { hasAccess: false, plan: null, status: 'inactive' };
  }
  try {
    const allowedProducts =
      product === 'hiddenroles_elite'
        ? 'in.(hiddenroles_elite,westrel_bundle)'
        : 'in.(hiddenroles,hiddenroles_elite,westrel_bundle)';
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/user_entitlements?user_id=eq.${encodeURIComponent(session.user.id)}&product=${allowedProducts}&status=eq.active&select=product,plan,status,expires_at&limit=5`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${session.access_token}`,
        },
      }
    );
    if (!res.ok) return { hasAccess: false, plan: null, status: 'inactive' };
    const rows = await res.json().catch(() => []);
    if (!Array.isArray(rows) || rows.length === 0) {
      return { hasAccess: false, plan: null, status: 'inactive' };
    }
    const now = Date.now();
    const activeRow = rows.find(
      (row) => row?.status === 'active' && (!row.expires_at || new Date(row.expires_at).getTime() > now)
    );
    if (!activeRow) {
      return { hasAccess: false, plan: null, status: 'expired' };
    }
    return {
      hasAccess: true,
      product: activeRow.product,
      plan: activeRow.plan,
      status: 'active',
      expiresAt: activeRow.expires_at || null,
    };
  } catch {
    return { hasAccess: false, plan: null, status: 'inactive' };
  }
}
