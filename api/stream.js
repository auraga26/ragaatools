export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();
  const id = String(req.query.id || "").trim();
  if (!id) return res.status(400).json({ ok: false, error: "Parameter id wajib diisi" });

  try {
    const upstream = `https://www.jiosaavn.com/api.php?__call=song.getDetails&_format=json&_marker=0&api_version=4&ctx=web6dot0&pids=${encodeURIComponent(id)}`;
    const response = await fetch(upstream, {
      headers: { "User-Agent": "Mozilla/5.0", "Accept": "application/json,text/plain,*/*" }
    });
    if (!response.ok) throw new Error(`JioSaavn mengembalikan HTTP ${response.status}`);
    const raw = await response.json();
    const song = raw[id] || Object.values(raw)[0];
    if (!song) return res.status(404).json({ ok: false, error: "Lagu tidak ditemukan" });

    // URL media terenkripsi/berkualitas tinggi tidak selalu tersedia melalui endpoint publik.
    // Endpoint ini hanya mengembalikan metadata; jangan menganggapnya sebagai URL audio langsung.
    return res.status(200).json({
      ok: true,
      song: {
        id: song.id,
        title: song.song,
        artist: song.primary_artists,
        album: song.album,
        image: song.image,
        duration: Number(song.duration || 0),
        media_url: song.media_url || song.media_preview_url || ""
      }
    });
  } catch (error) {
    return res.status(502).json({ ok: false, error: "Gagal mengambil detail lagu", detail: error.message });
  }
}
