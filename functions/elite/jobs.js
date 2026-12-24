/**
 * Converts Cashfree's HTTP POST redirect back to `/elite/jobs` into a clean 303 GET
 * redirect so Cloudflare Pages never returns HTTP 405 Method Not Allowed.
 */

export async function onRequestPost(context) {
  const { request } = context;
  const url = new URL(request.url);
  const target = new URL('/elite/jobs', url.origin);
  url.searchParams.forEach((value, key) => target.searchParams.set(key, value));

  try {
    const ct = request.headers.get('content-type') || '';
    if (ct.includes('application/x-www-form-urlencoded') || ct.includes('multipart/form-data')) {
      const form = await request.formData();
      for (const field of ['order_id', 'subscription_id', 'cf_status', 'status']) {
        const val = form.get(field);
        if (val && !target.searchParams.has(field)) {
          target.searchParams.set(field, String(val));
        }
      }
    }
  } catch {
    // Ignore body parse errors
  }

  return Response.redirect(target.toString(), 303);
}
