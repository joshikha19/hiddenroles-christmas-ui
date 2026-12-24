/**
 * POST /api/webhooks/cashfree
 * Verifies Cashfree HMAC-SHA256 webhook signature and updates
 * `public.user_entitlements` (for HiddenRoles, HiddenRoles Elite & bundles)
 * in our shared Supabase project.
 */

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

async function computeHmacBase64(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  const bytes = new Uint8Array(sig);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function mapStatus(eventType, rawStatus) {
  const type = String(eventType || '').toUpperCase();
  const status = String(rawStatus || '').toUpperCase();
  if (
    type.includes('ACTIVATED') ||
    type.includes('PAYMENT_SUCCESS') ||
    status === 'ACTIVE' ||
    status === 'SUCCESS' ||
    status === 'PAID'
  ) {
    return 'active';
  }
  if (type.includes('CANCELLED') || status === 'CANCELLED') return 'cancelled';
  if (type.includes('FAILED') || status === 'ON_HOLD' || status === 'PAST_DUE') return 'past_due';
  return 'inactive';
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const webhookSecret = env.CASHFREE_WEBHOOK_SECRET;
  const supabaseUrl = env.SUPABASE_URL;
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;

  if (!webhookSecret || !supabaseUrl || !serviceRoleKey) {
    return json({ error: 'Webhook or Supabase env vars are not configured.' }, 503);
  }

  try {
    const rawBody = await request.text();
    const signatureHeader = request.headers.get('x-webhook-signature') || '';
    const timestampHeader = request.headers.get('x-webhook-timestamp') || '';

    if (!signatureHeader || !timestampHeader) {
      return json({ error: 'Missing Cashfree webhook signature headers.' }, 401);
    }

    const expected = await computeHmacBase64(webhookSecret, `${timestampHeader}${rawBody}`);
    if (!timingSafeEqual(expected, signatureHeader)) {
      return json({ error: 'Invalid webhook signature.' }, 401);
    }

    const event = JSON.parse(rawBody);
    const data = event?.data || {};
    const order = data?.order || null;
    const payment = data?.payment || null;
    const sub = data?.subscription || data;

    const isOrderEvent = Boolean(order?.order_id);
    const tags = (isOrderEvent ? order?.order_tags : sub?.subscription_tags) || {};
    const userId = tags.user_id || data?.order_tags?.user_id || data?.subscription_tags?.user_id || null;
    const plan = tags.plan || (isOrderEvent ? 'lifetime_pass' : 'monthly_pro');
    const product = tags.product || (plan.startsWith('elite_') ? 'hiddenroles_elite' : 'hiddenroles');

    const rawStatus = isOrderEvent
      ? payment?.payment_status || order?.order_status
      : sub?.subscription_status;
    const status = mapStatus(event?.type, rawStatus);

    if (!userId) {
      return json({ received: true, ignored: 'No user_id attached to payment tags.' });
    }

    const expiresAt =
      plan === 'weekly_sprint' && status === 'active'
        ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
        : isOrderEvent
          ? null
          : sub?.current_cycle_end || sub?.next_schedule_date || null;

    const upsertRows = [
      {
        user_id: userId,
        product,
        plan,
        status,
        expires_at: expiresAt,
        updated_at: new Date().toISOString(),
      },
    ];

    // If the user bought a bundle (Lifetime Pass / Elite Lifetime), also unlock CarryOn Pro
    if (product === 'westrel_bundle' && status === 'active') {
      upsertRows.push(
        {
          user_id: userId,
          product: 'hiddenroles',
          plan,
          status: 'active',
          expires_at: null,
          updated_at: new Date().toISOString(),
        },
        {
          user_id: userId,
          product: 'hiddenroles_elite',
          plan,
          status: 'active',
          expires_at: null,
          updated_at: new Date().toISOString(),
        }
      );
    }

    const sbRes = await fetch(
      `${supabaseUrl.replace(/\/$/, '')}/rest/v1/user_entitlements?on_conflict=user_id,product`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify(upsertRows),
      }
    );

    if (!sbRes.ok) {
      const errText = await sbRes.text().catch(() => '');
      return json({ error: 'Failed to update Supabase entitlements.', details: errText }, 502);
    }

    return json({ received: true, userId, product, plan, status });
  } catch (err) {
    return json({ error: err?.message || 'Webhook processing failed.' }, 500);
  }
}
