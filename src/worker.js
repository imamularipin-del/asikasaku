// Meneruskan /api ke Apps Script. URL-nya diambil dari rahasia GAS_URL.
export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api') return env.ASSETS.fetch(request);
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
    if (!env.GAS_URL) return Response.json({ ok: false, error: 'GAS_URL belum diisi di Cloudflare' });
    const r = await fetch(env.GAS_URL, { method: 'POST', body: await request.text() });
    return new Response(r.body, { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  }
};
