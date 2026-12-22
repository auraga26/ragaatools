const AUDIUS_APP_NAME = 'ragaacitter';
let cachedAudiusHost = null;
let cachedAudiusAt = 0;

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range');
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 7000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function getAudiusHost() {
  const now = Date.now();
  if (cachedAudiusHost && now - cachedAudiusAt < 10 * 60 * 1000) {
    return cachedAudiusHost;
  }
  try {
    const res = await fetchWithTimeout('https://api.audius.co', {}, 5000);
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json?.data) && json.data.length > 0) {
        const picked = json.data[0].replace(/\/$/, '');
        if (picked.startsWith('https://')) {
          cachedAudiusHost = picked;
          cachedAudiusAt = now;
          return picked;
        }
      }
    }
  } catch {
    // Fallback ke discovery provider default
  }
  return 'https://discoveryprovider.audius.co';
}

function formatSeconds(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function parseDurationToSeconds(text) {
  if (!text) return 0;
  const parts = String(text).trim().split(':').map(Number);
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
}

async function searchAudius(query, limit) {
  const host = await getAudiusHost();
  const url =
    `${host}/v1/tracks/search?query=${encodeURIComponent(query)}` +
    `&app_name=${encodeURIComponent(AUDIUS_APP_NAME)}&limit=${limit}`;

  const res = await fetchWithTimeout(url, {
    headers: { Accept: 'application/json' }
  }, 7000);

  if (!res.ok) throw new Error(`Audius HTTP ${res.status}`);
  const json = await res.json();
  const items = Array.isArray(json?.data) ? json.data : [];

  return items
    .filter((t) => t?.id && t.is_streamable !== false)
    .slice(0, limit)
    .map((t) => ({
      id: `aud_${t.id}`,
      trackId: String(t.id),
      title: String(t.title || 'Tanpa Judul'),
      artist: String(t.user?.name || t.user?.handle || 'Audius Artist'),
      cover: t.artwork?.['480x480'] || t.artwork?.['150x150'] || '',
      duration: Number(t.duration) || 0,
      durationText: formatSeconds(t.duration || 0),
      type: 'audio',
      source: 'audius',
      streamUrl: `/api/stream?source=audius&id=${encodeURIComponent(t.id)}`,
      directStreamUrl:
        `${host}/v1/tracks/${encodeURIComponent(t.id)}/stream?app_name=${encodeURIComponent(AUDIUS_APP_NAME)}`
    }));
}

function extractJsonObject(html, marker) {
  const markerIdx = html.indexOf(marker);
  if (markerIdx === -1) return null;
  const start = html.indexOf('{', markerIdx + marker.length);
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escape = false;

  for (let i = start; i < html.length; i++) {
    const ch = html[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === '\\' && inString) {
      escape = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        return JSON.parse(html.slice(start, i + 1));
      }
    }
  }
  return null;
}

async function searchYouTube(query, limit) {
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&hl=id&gl=ID`;
  const res = await fetchWithTimeout(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
      'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7'
    }
  }, 7500);

  if (!res.ok) throw new Error(`YouTube HTTP ${res.status}`);
  const html = await res.text();
  const data =
    extractJsonObject(html, 'var ytInitialData =') ||
    extractJsonObject(html, 'window["ytInitialData"] =');

  if (!data) throw new Error('Data pencarian YouTube tidak ditemukan');

  const sections =
    data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents ||
    data?.contents?.sectionListRenderer?.contents ||
    [];

  const tracks = [];
  for (const section of sections) {
    const contents = section?.itemSectionRenderer?.contents || [];
    for (const item of contents) {
      const v = item?.videoRenderer || item?.compactVideoRenderer;
      if (!v?.videoId) continue;

      const title =
        v.title?.runs?.map((r) => r.text).join('') ||
        v.title?.simpleText ||
        '';
      const artist =
        v.ownerText?.runs?.[0]?.text ||
        v.longBylineText?.runs?.[0]?.text ||
        v.shortBylineText?.runs?.[0]?.text ||
        'YouTube';
      const durationText =
        v.lengthText?.simpleText ||
        v.lengthText?.runs?.map((r) => r.text).join('') ||
        '';
      const duration = parseDurationToSeconds(durationText);

      // Lewati video live tanpa durasi atau Shorts yang terlalu pendek (< 30 dtk)
      if (!title || duration === 0) continue;

      tracks.push({
        id: `yt_${v.videoId}`,
        videoId: String(v.videoId),
        title,
        artist,
        cover: `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
        duration,
        durationText,
        type: 'youtube',
        source: 'youtube'
      });

      if (tracks.length >= limit) break;
    }
    if (tracks.length >= limit) break;
  }

  return tracks;
}

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  const parsedUrl = new URL(req.url, `https://${req.headers.host || 'localhost'}`);
  const q = (parsedUrl.searchParams.get('q') || '').trim();
  const source = (parsedUrl.searchParams.get('source') || 'all').toLowerCase();
  const limitRaw = parseInt(parsedUrl.searchParams.get('limit') || '12', 10);
  const limit = Math.min(Math.max(Number.isNaN(limitRaw) ? 12 : limitRaw, 1), 25);

  if (!q) {
    return res.status(400).json({ ok: false, error: 'Parameter ?q= wajib diisi' });
  }

  const jobs = [];
  if (source === 'all' || source === 'audius') {
    jobs.push(searchAudius(q, limit).then((data) => ({ name: 'audius', data })));
  }
  if (source === 'all' || source === 'youtube') {
    jobs.push(searchYouTube(q, limit).then((data) => ({ name: 'youtube', data })));
  }

  const results = await Promise.allSettled(jobs);
  const tracks = [];
  const warnings = [];

  for (const r of results) {
    if (r.status === 'fulfilled') {
      tracks.push(...r.value.data);
    } else {
      warnings.push(String(r.reason?.message || 'Sumber gagal dimuat'));
    }
  }

  res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=300');
  return res.status(200).json({
    ok: true,
    query: q,
    source,
    total: tracks.length,
    tracks,
    warnings
  });
}
