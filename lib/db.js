// Helper kecil untuk Supabase REST API (tanpa library tambahan).
// Hanya dipakai di server — SUPABASE_SERVICE_KEY tidak pernah dikirim ke browser.

export async function db(path, { method = "GET", body, prefer } = {}) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_KEY belum diisi");

  const res = await fetch(`${url}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(prefer ? { Prefer: prefer } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`DB ${res.status}: ${await res.text()}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export const ORDER_TTL_MS = 10 * 60 * 1000; // QR berlaku 10 menit

export function defaultMarkup() {
  const n = parseInt(process.env.DEFAULT_MARKUP || "1000", 10);
  return Number.isFinite(n) ? n : 1000;
}

export function sellPrice(product) {
  const markup = product.markup ?? defaultMarkup();
  return product.cost + markup;
}

// Pesanan "pending" yang lewat 10 menit dianggap kedaluwarsa.
export function effectiveStatus(order) {
  if (order.status === "pending" && Date.now() - new Date(order.created_at).getTime() > ORDER_TTL_MS) {
    return "expired";
  }
  return order.status;
}
