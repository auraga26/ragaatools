import { db, effectiveStatus } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";

export async function GET(req) {
  if (!isAdmin(req)) return unauthorized();
  try {
    const rows = await db("orders?select=*&order=created_at.desc&limit=300");
    return Response.json({ orders: rows.map((o) => ({ ...o, status: effectiveStatus(o) })) });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}

// Ubah status: paid (uang sudah masuk), done (sudah dikirim ke pembeli), cancelled.
export async function PATCH(req) {
  if (!isAdmin(req)) return unauthorized();
  try {
    const { id, status, delivery } = await req.json();
    if (!["paid", "done", "cancelled", "pending"].includes(status)) {
      return Response.json({ error: "Status tidak dikenal" }, { status: 400 });
    }
    const patch = { status };
    const now = new Date().toISOString();
    if (status === "paid") patch.paid_at = now;
    if (status === "done") {
      patch.done_at = now;
      patch.delivery = String(delivery || "").slice(0, 2000);
    }
    const [o] = await db(`orders?id=eq.${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: patch,
      prefer: "return=representation",
    });
    if (!o) return Response.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });
    if (status === "done" && !o.paid_at) {
      await db(`orders?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", body: { paid_at: now } });
    }
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
