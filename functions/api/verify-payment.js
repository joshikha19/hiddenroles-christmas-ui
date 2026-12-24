/**
 * GET /api/verify-payment?order_id=... OR ?subscription_id=...
 * Checks the live payment/subscription status directly with Cashfree so
 * `/jobs` and `/elite/jobs` can display accurate success/pending/failed banners.
 */

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const orderId = url.searchParams.get('order_id') || '';
  const subscriptionId = url.searchParams.get('subscription_id') || '';

  if (!orderId && !subscriptionId) {
    return json({ error: 'Missing order_id or subscription_id.' }, 400);
  }

  const appId = env.CASHFREE_APP_ID;
  const secretKey = env.CASHFREE_SECRET_KEY;
  const cashfreeEnv = (env.CASHFREE_ENV || 'sandbox').toLowerCase();

  if (!appId || !secretKey) {
    return json({ error: 'Cashfree credentials are not configured.' }, 503);
  }

  const baseUrl =
    cashfreeEnv === 'production'
      ? 'https://api.cashfree.com/pg'
      : 'https://sandbox.cashfree.com/pg';

  const endpoint = orderId
    ? `${baseUrl}/orders/${encodeURIComponent(orderId)}`
    : `${baseUrl}/subscriptions/${encodeURIComponent(subscriptionId)}`;

  try {
    const cfRes = await fetch(endpoint, {
      headers: {
        'x-api-version': '2025-01-01',
        'x-client-id': appId,
        'x-client-secret': secretKey,
      },
    });

    const data = await cfRes.json().catch(() => ({}));
    if (!cfRes.ok) {
      return json(
        { state: 'unknown', rawStatus: null, error: data.message || 'Could not verify payment.' },
        cfRes.status
      );
    }

    const rawStatus = String(
      orderId ? data.order_status : data.subscription_status || ''
    ).toUpperCase();

    let state = 'pending';
    if (['PAID', 'ACTIVE'].includes(rawStatus)) {
      state = 'success';
    } else if (
      ['FAILED', 'CANCELLED', 'CUSTOMER_CANCELLED', 'EXPIRED', 'TERMINATED', 'USER_DROPPED', 'INITIALIZED'].includes(rawStatus)
    ) {
      state = rawStatus === 'INITIALIZED' ? 'cancelled' : 'failed';
    }

    return json({
      state,
      rawStatus,
      type: orderId ? 'order' : 'subscription',
      referenceId: orderId || subscriptionId,
    });
  } catch (err) {
    return json({ state: 'unknown', error: err?.message || 'Verification failed.' }, 500);
  }
}
