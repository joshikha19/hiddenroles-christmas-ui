/**
 * POST /api/checkout
 * Cashfree Payments v3 checkout handler for HiddenRoles & HiddenRoles Elite.
 * Supports auto-region INR (India — UPI/RuPay/cards) and USD (Global — cards).
 *
 * Prices are strictly enforced server-side — clients cannot override amounts.
 *
 * Required Cloudflare Pages env vars:
 *   - CASHFREE_APP_ID
 *   - CASHFREE_SECRET_KEY
 *   - CASHFREE_ENV ('sandbox' | 'production')
 */

const PLAN_CONFIG = {
  weekly_sprint: {
    mode: 'order',
    product: 'hiddenroles',
    USD: { amount: 9.99 },
    INR: { amount: 199.0 },
  },
  monthly_pro: {
    mode: 'subscription',
    product: 'hiddenroles',
    USD: { amount: 19.99, planIdEnv: 'CASHFREE_PLAN_HR_MONTHLY_USD', defaultPlanId: 'hiddenroles_pro_monthly_usd' },
    INR: { amount: 499.0, planIdEnv: 'CASHFREE_PLAN_HR_MONTHLY_INR', defaultPlanId: 'hiddenroles_pro_monthly_inr' },
  },
  lifetime_pass: {
    mode: 'order',
    product: 'westrel_bundle',
    USD: { amount: 49.0 },
    INR: { amount: 1999.0 },
  },
  elite_monthly: {
    mode: 'subscription',
    product: 'hiddenroles_elite',
    USD: { amount: 29.0, planIdEnv: 'CASHFREE_PLAN_ELITE_MONTHLY_USD', defaultPlanId: 'hiddenroles_elite_monthly_usd' },
    INR: { amount: 999.0, planIdEnv: 'CASHFREE_PLAN_ELITE_MONTHLY_INR', defaultPlanId: 'hiddenroles_elite_monthly_inr' },
  },
  elite_lifetime: {
    mode: 'order',
    product: 'westrel_bundle',
    USD: { amount: 79.0 },
    INR: { amount: 2999.0 },
  },
};

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const body = await request.json().catch(() => ({}));
    const planKey = String(body.plan || 'lifetime_pass');
    const config = PLAN_CONFIG[planKey];

    if (!config) {
      return json({ error: 'Unknown plan selected.' }, 400);
    }

    const customerEmail = (body.email || '').trim();
    const customerName = (body.name || 'Westrel User').trim();
    const customerPhone = (body.phone || '9999999999').trim();
    const userId = body.userId || null;

    if (!customerEmail || !customerEmail.includes('@')) {
      return json({ error: 'Valid email address is required.' }, 400);
    }

    const cfCountry = String(
      request.cf?.country || request.headers.get('cf-ipcountry') || 'US'
    ).toUpperCase();
    const requestedCurrency = String(body.currency || '').toUpperCase();
    const currency =
      requestedCurrency === 'INR' || requestedCurrency === 'USD'
        ? requestedCurrency
        : cfCountry === 'IN'
          ? 'INR'
          : 'USD';

    const appId = env.CASHFREE_APP_ID;
    const secretKey = env.CASHFREE_SECRET_KEY;
    const cashfreeEnv = (env.CASHFREE_ENV || 'sandbox').toLowerCase();

    if (!appId || !secretKey) {
      return json(
        {
          error: 'Cashfree credentials are not configured in this environment.',
          hint: 'Set CASHFREE_APP_ID, CASHFREE_SECRET_KEY, and CASHFREE_ENV in Cloudflare Pages.',
        },
        503
      );
    }

    const baseUrl =
      cashfreeEnv === 'production'
        ? 'https://api.cashfree.com/pg'
        : 'https://sandbox.cashfree.com/pg';

    const origin = new URL(request.url).origin;
    const returnPath = planKey.startsWith('elite_') ? '/elite/jobs' : '/jobs';
    const priceInfo = config[currency];

    // ── One-time Order (Weekly Sprint, Lifetime Pass, Elite Lifetime) ────────
    if (config.mode === 'order') {
      const orderId = `hr_${planKey}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const payload = {
        order_id: orderId,
        order_amount: priceInfo.amount,
        order_currency: currency,
        customer_details: {
          customer_id: userId || `cust_${Date.now()}`,
          customer_name: customerName,
          customer_email: customerEmail,
          customer_phone: customerPhone,
        },
        order_meta: {
          return_url: `${origin}${returnPath}?order_id=${encodeURIComponent(orderId)}`,
        },
        order_tags: {
          plan: planKey,
          product: config.product,
          currency,
          user_id: userId || '',
        },
      };

      const cfRes = await fetch(`${baseUrl}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-version': '2025-01-01',
          'x-client-id': appId,
          'x-client-secret': secretKey,
        },
        body: JSON.stringify(payload),
      });

      const cfData = await cfRes.json().catch(() => ({}));
      if (!cfRes.ok) {
        return json(
          { error: cfData.message || 'Failed to create Cashfree order.', details: cfData },
          cfRes.status
        );
      }

      return json({
        plan: planKey,
        product: config.product,
        amount: priceInfo.amount,
        currency,
        order_id: cfData.order_id || orderId,
        payment_session_id: cfData.payment_session_id || null,
        environment: cashfreeEnv,
      });
    }

    // ── Recurring Subscription (Monthly Pro, Elite Monthly) ──────────────────
    const planId = env[priceInfo.planIdEnv] || priceInfo.defaultPlanId;
    const subscriptionId = `hr_sub_${planKey}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const subPayload = {
      subscription_id: subscriptionId,
      plan_details: {
        plan_id: planId,
      },
      customer_details: {
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone,
      },
      subscription_meta: {
        return_url: `${origin}${returnPath}?subscription_id=${encodeURIComponent(subscriptionId)}`,
        notification_channel: ['EMAIL'],
      },
      subscription_tags: {
        plan: planKey,
        product: config.product,
        currency,
        user_id: userId || '',
      },
    };

    const cfRes = await fetch(`${baseUrl}/subscriptions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-version': '2025-01-01',
        'x-client-id': appId,
        'x-client-secret': secretKey,
      },
      body: JSON.stringify(subPayload),
    });

    const cfData = await cfRes.json().catch(() => ({}));
    if (!cfRes.ok) {
      return json(
        { error: cfData.message || 'Failed to create Cashfree subscription session.', details: cfData },
        cfRes.status
      );
    }

    return json({
      plan: planKey,
      product: config.product,
      amount: priceInfo.amount,
      currency,
      subscription_id: cfData.subscription_id || subscriptionId,
      subscription_session_id: cfData.subscription_session_id || cfData.session_id || null,
      environment: cashfreeEnv,
    });
  } catch (err) {
    return json({ error: err?.message || 'Unexpected checkout error.' }, 500);
  }
}
