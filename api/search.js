export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const query = String(req.query.q || "").trim();
  if (!query) return res.status(400).json({ ok: false, error: "Parameter q wajib diisi" });

  try {
    const upstream = `https://www.jiosaavn.com/api.php?__call=search.getResults&_format=json&_marker=0&api_version=4&ctx=web6dot0&p=1&q=${encodeURIComponent(query)}`;
    const response = await fetch(upstream, {
      headers: { "User-Agent": "Mozilla/5.0", "Accept": "application/json,text/plain,*/*" }
    });
    if (!response.ok) throw new Error(`JioSaavn mengembalikan HTTP ${response.status}`);

    const raw = await response.json();
    const results = (raw.results || []).map(song => ({
      id: song.id,
      title: song.title,
      artist: song.more_info?.artistMap?.primary_artists?.map(a => a.name).join(", ") || song.subtitle || "",
      album: song.album || "",
      image: song.image || "",
      duration: Number(song.more_info?.duration || 0),
      url: song.url || "",
      media_url: song.more_info?.encrypted_media_url || "",
      language: song.language || ""
    }));

    return res.status(200).json({ ok: true, query, results });
  } catch (error) {
    return res.status(502).json({ ok: false, error: "Gagal mengambil hasil dari JioSaavn", detail: error.message });
  }
}
