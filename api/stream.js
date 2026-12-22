const AUDIUS_APP_NAME = 'ragaacitter';
let cachedHost = null;
let cachedHostAt = 0;

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Length, Content-Range, Accept-Ranges');
}

async function getAudiusHost() {
  const now = Date.now();
  if (cachedHost && now - cachedHostAt < 10 * 60 * 1000) return cachedHost;
  try {
    const r = await fetch('https://api.audius.co');
    if (r.ok) {
      const j = await r.json();
      if (Array.isArray(j?.data) && j.data[0]?.startsWith('https://')) {
        cachedHost = j.data[0].replace(/\/$/, '');
        cachedHostAt = now;
        return cachedHost;
      }
    }
  } catch {
    // pakai fallback
  }
  return 'https://discoveryprovider.audius.co';
}

function isSafeExternalHttpsUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();

    if (
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.startsWith('[') ||
      /^\d+\.\d+\.\d+\.\d+$/.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  const parsedUrl = new URL(req.url, `https://${req.headers.host || 'localhost'}`);
  const source = (parsedUrl.searchParams.get('source') || '').toLowerCase();
  const trackId = (parsedUrl.searchParams.get('id') || '').trim();
  const mode = (parsedUrl.searchParams.get('mode') || '').toLowerCase();
  const targetUrl = (parsedUrl.searchParams.get('url') || '').trim();

  // Jalur 1: Audius full MP3 stream (redirect langsung ke CDN)
  if (source === 'audius') {
    if (!/^[a-zA-Z0-9_-]{3,40}$/.test(trackId)) {
      return res.status(400).json({ ok: false, error: 'ID track Audius tidak valid' });
    }
    try {
      const host = await getAudiusHost();
      const apiStreamUrl =
        `${host}/v1/tracks/${encodeURIComponent(trackId)}/stream?app_name=${encodeURIComponent(AUDIUS_APP_NAME)}`;

      const upstream = await fetch(apiStreamUrl, { redirect: 'manual' });
      const location = upstream.headers.get('location');

      if (location && location.startsWith('https://')) {
        if (mode === 'info') {
          return res.status(200).json({ ok: true, streamUrl: location });
        }
        res.setHeader('Location', location);
        return res.status(302).end();
      }

      if (mode === 'info') {
        return res.status(200).json({ ok: true, streamUrl: apiStreamUrl });
      }
      res.setHeader('Location', apiStreamUrl);
      return res.status(302).end();
    } catch (err) {
      return res.status(502).json({
        ok: false,
        error: 'Gagal mengambil stream Audius',
        detail: String(err?.message || '')
      });
    }
  }

  // Jalur 2: Proxy CORS + Range untuk URL MP3/M4A HTTPS eksternal
  if (targetUrl) {
    if (!isSafeExternalHttpsUrl(targetUrl)) {
      return res.status(400).json({ ok: false, error: 'URL audio harus HTTPS publik yang valid' });
    }

    const forwardHeaders = {
      'User-Agent': 'Mozilla/5.0 RagaMusicServer/1.0'
    };
    if (req.headers.range) {
      forwardHeaders.Range = req.headers.range;
    }

    try {
      const upstream = await fetch(targetUrl, {
        headers: forwardHeaders,
        redirect: 'follow'
      });

      if (!upstream.ok && upstream.status !== 206) {
        return res.status(upstream.status).json({
          ok: false,
          error: `Server audio mengembalikan status ${upstream.status}`
        });
      }

      const contentType = upstream.headers.get('content-type') || 'audio/mpeg';
      const contentLength = upstream.headers.get('content-length');
      const contentRange = upstream.headers.get('content-range');
      const acceptRanges = upstream.headers.get('accept-ranges') || 'bytes';

      res.status(upstream.status);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Accept-Ranges', acceptRanges);
      if (contentLength) res.setHeader('Content-Length', contentLength);
      if (contentRange) res.setHeader('Content-Range', contentRange);

      if (!upstream.body) return res.end();

      const reader = upstream.body.getReader();
      req.on('close', () => {
        reader.cancel().catch(() => {});
      });

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(Buffer.from(value));
      }
      return res.end();
    } catch (err) {
      return res.status(502).json({
        ok: false,
        error: 'Gagal streaming audio eksternal',
        detail: String(err?.message || '')
      });
    }
  }

  return res.status(400).json({
    ok: false,
    error: 'Gunakan ?source=audius&id=TRACK_ID atau ?url=https://...'
  });
}
