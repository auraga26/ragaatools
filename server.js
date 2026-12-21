require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const COBALT_API_URL = (process.env.COBALT_API_URL || '').replace(/\/+$/, '');
const COBALT_API_KEY = process.env.COBALT_API_KEY || '';

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '12kb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/api/', rateLimit({ windowMs: 60 * 1000, limit: 12, standardHeaders: 'draft-7', legacyHeaders: false }));

const allowedHosts = [
  'tiktok.com', 'www.tiktok.com', 'vm.tiktok.com', 'vt.tiktok.com',
  'instagram.com', 'www.instagram.com', 'instagr.am',
  'youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be',
  'pinterest.com', 'www.pinterest.com', 'pin.it'
];
function validSource(raw) {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    return allowedHosts.some(h => host === h || host.endsWith('.' + h));
  } catch { return false; }
}

app.get('/api/health', async (_req, res) => {
  if (!COBALT_API_URL) return res.status(503).json({ ok: false, message: 'COBALT_API_URL belum diatur.' });
  try {
    const r = await fetch(COBALT_API_URL + '/', { signal: AbortSignal.timeout(8000) });
    const data = await r.json();
    res.status(r.ok ? 200 : 502).json({ ok: r.ok, cobalt: data.cobalt?.version || 'terhubung', services: data.cobalt?.services || [] });
  } catch {
    res.status(502).json({ ok: false, message: 'Mesin Cobalt belum dapat dihubungi.' });
  }
});

app.post('/api/download', async (req, res) => {
  const { url, videoQuality = '1080', downloadMode = 'auto', audioFormat = 'mp3' } = req.body || {};
  if (typeof url !== 'string' || !validSource(url)) {
    return res.status(400).json({ error: 'Masukkan URL HTTPS TikTok, Instagram, YouTube, atau Pinterest yang valid.' });
  }
  if (!COBALT_API_URL) return res.status(503).json({ error: 'Backend belum dikonfigurasi. Isi COBALT_API_URL di file .env.' });
  const qualities = ['max', '2160', '1440', '1080', '720', '480', '360', '240', '144'];
  if (!qualities.includes(String(videoQuality))) return res.status(400).json({ error: 'Kualitas video tidak valid.' });
  if (!['auto', 'audio', 'mute'].includes(downloadMode)) return res.status(400).json({ error: 'Mode download tidak valid.' });
  if (!['best', 'mp3', 'ogg', 'wav', 'opus'].includes(audioFormat)) return res.status(400).json({ error: 'Format audio tidak valid.' });

  try {
    const headers = { Accept: 'application/json', 'Content-Type': 'application/json' };
    if (COBALT_API_KEY) headers.Authorization = `Api-Key ${COBALT_API_KEY}`;
    const response = await fetch(COBALT_API_URL + '/', {
      method: 'POST', headers,
      body: JSON.stringify({ url, videoQuality: String(videoQuality), downloadMode, audioFormat, filenameStyle: 'pretty' }),
      signal: AbortSignal.timeout(45000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) return res.status(response.status === 429 ? 429 : 502).json({ error: data.error?.code || 'Mesin downloader menolak permintaan.' });
    res.json(data);
  } catch (err) {
    const timeout = err.name === 'TimeoutError' || err.name === 'AbortError';
    res.status(502).json({ error: timeout ? 'Permintaan ke mesin downloader terlalu lama. Coba lagi.' : 'Tidak dapat terhubung ke mesin downloader.' });
  }
});

app.get('*', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.listen(PORT, () => console.log(`HYPER DOWNLOADER berjalan di http://localhost:${PORT}`));
