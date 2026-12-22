export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(204).end();

  return res.status(200).json({
    ok: true,
    service: 'raga-music-server',
    mode: 'full-track (audius + youtube + custom-mp3)',
    endpoints: [
      '/api/health',
      '/api/tracks',
      '/api/search?q=judul+lagu&source=all',
      '/api/stream?source=audius&id=TRACK_ID',
      '/api/stream?url=https://domain.com/lagu.mp3'
    ],
    time: new Date().toISOString()
  });
}
