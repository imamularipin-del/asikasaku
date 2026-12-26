// Meneruskan /api ke Apps Script (rahasia GAS_URL) dan menjelaskan penyebab kalau gagal.
const balas = (data) => Response.json(data, { headers: { 'cache-control': 'no-store' } });
const gagal = (error) => balas({ ok: false, error });

async function teruskan(env, body) {
  const url = (env.GAS_URL || '').trim();
  if (!url) return gagal('GAS_URL belum diisi di Settings > Variables and Secrets');
  if (!url.startsWith('https://script.google.com/') || !url.endsWith('/exec'))
    return gagal('GAS_URL salah: harus diawali https://script.google.com/ dan berakhiran /exec');
  try { const q = JSON.parse(body); q.key = (env.API_KEY || '').trim(); body = JSON.stringify(q); }
  catch (e) { return gagal('Permintaan tidak valid'); }
  let r, teks;
  try { r = await fetch(url, { method: 'POST', body }); teks = await r.text(); }
  catch (e) { return gagal('Cloudflare tidak bisa menghubungi Apps Script: ' + e.message); }
  try {
    const hasil = JSON.parse(teks);
    if (!hasil.ok && String(hasil.error).includes('API_KEY')) {
      const n = (env.API_KEY || '').trim().length;
      hasil.error += n ? ` (kunci di Cloudflare: ${n} karakter; samakan dengan Apps Script, tanpa spasi)` : ' (API_KEY belum terbaca di Cloudflare)';
    }
    return balas(hasil);
  } catch (e) {}
  if (teks.includes('doPost')) return gagal('Deployment belum berisi doPost: tempel Code.gs terbaru, lalu Deploy Versi baru');
  if (r.status === 401 || r.status === 403 || teks.includes('accounts.google.com'))
    return gagal('Akses ditolak: atur deployment ke "Siapa saja", bukan "Siapa saja yang memiliki akun Google"');
  if (r.status === 404) return gagal('Deployment tidak ditemukan: salin ulang URL /exec yang aktif');
  return gagal('Apps Script membalas bukan data (status ' + r.status + '). Cek Eksekusi di Apps Script');
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api') return env.ASSETS.fetch(request);
    // Dibuka langsung di browser = tes sambungan
    const body = request.method === 'POST' ? await request.text() : JSON.stringify({ fn: 'info' });
    return teruskan(env, body);
  }
};
