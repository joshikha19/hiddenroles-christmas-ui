/**
 * GET /api/region
 * Returns the visitor's country and default display/checkout currency
 * using Cloudflare's built-in `request.cf.country` header (free, no cookies).
 */

export async function onRequestGet(context) {
  const { request } = context;
  const country = String(
    request.cf?.country || request.headers.get('cf-ipcountry') || 'US'
  ).toUpperCase();
  const currency = country === 'IN' ? 'INR' : 'USD';

  return new Response(JSON.stringify({ country, currency }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}
