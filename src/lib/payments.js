/**
 * Shared Cashfree v3 checkout & auto-region currency helper for HiddenRoles.
 * Mirrors the exact payment flow used on westrel.tech.
 */

export async function detectCurrency() {
  try {
    const res = await fetch('/api/region', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data?.currency === 'INR' || data?.currency === 'USD') {
        return data.currency;
      }
    }
  } catch {
    // Local Vite dev fallback
  }
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.includes('Kolkata') || tz.includes('Calcutta')) {
      return 'INR';
    }
  } catch {
    // Ignore
  }
  return 'USD';
}

export function loadCashfreeSdk() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.Cashfree) return Promise.resolve(window.Cashfree);
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-cashfree-sdk="true"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.Cashfree || null), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Cashfree SDK.')), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
    script.async = true;
    script.dataset.cashfreeSdk = 'true';
    script.onload = () => resolve(window.Cashfree || null);
    script.onerror = () => reject(new Error('Failed to load Cashfree checkout SDK.'));
    document.head.appendChild(script);
  });
}

export async function startCashfreeCheckout({ plan, currency, email, name, userId }) {
  const res = await fetch('/api/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ plan, currency, email, name, userId }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { ok: false, status: res.status, error: data.error || 'Checkout is not configured in this environment yet.' };
  }

  const Cashfree = await loadCashfreeSdk();
  if (!Cashfree) {
    return { ok: false, error: 'Could not initialize Cashfree checkout SDK.' };
  }

  const mode = data.environment === 'production' ? 'production' : 'sandbox';
  const cashfree = Cashfree({ mode });

  if (data.payment_session_id) {
    await cashfree.checkout({
      paymentSessionId: data.payment_session_id,
      redirectTarget: '_self',
    });
    return { ok: true, redirected: true };
  }

  if (data.subscription_session_id) {
    await cashfree.subscriptionsCheckout({
      subsSessionId: data.subscription_session_id,
      redirectTarget: '_self',
    });
    return { ok: true, redirected: true };
  }

  return { ok: false, error: 'No Cashfree session ID returned.' };
}
