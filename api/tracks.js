// Edit daftar ini lalu push ke GitHub untuk memperbarui rekomendasi lagu admin.
// Tipe yang didukung:
// 1. "audio"   -> URL MP3/M4A langsung atau file di public/audio/nama-lagu.mp3
// 2. "youtube" -> videoId YouTube (diputar full durasi via embed anti-Error-153)

const RECOMMENDED_TRACKS = [
  // Contoh file MP3 sendiri di public/audio/lagu-ku.mp3:
  // {
  //   id: 'local-1',
  //   title: 'Judul Lagu Full',
  //   artist: 'Nama Artis',
  //   cover: '',
  //   duration: 215,
  //   durationText: '3:35',
  //   type: 'audio',
  //   source: 'custom',
  //   streamUrl: '/audio/lagu-ku.mp3',
  //   recommended: true
  // }
];

const DEFAULT_FEED_QUERY = 'indonesia lofi chill';

export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');

  if (req.method === 'OPTIONS') return res.status(204).end();

  return res.status(200).json({
    ok: true,
    defaultQuery: DEFAULT_FEED_QUERY,
    total: RECOMMENDED_TRACKS.length,
    tracks: RECOMMENDED_TRACKS
  });
}
