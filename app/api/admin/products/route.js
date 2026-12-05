import { db, defaultMarkup } from "@/lib/db";
import { isAdmin, unauthorized } from "@/lib/auth";

export async function GET(req) {
  if (!isAdmin(req)) return unauthorized();
  try {
    const products = await db("products?select=*&order=category.asc,cost.asc");
    return Response.json({ products, defaultMarkup: defaultMarkup() });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}

// Tambah produk baru (tanpa id) atau edit produk (dengan id).
export async function POST(req) {
  if (!isAdmin(req)) return unauthorized();
  try {
    const b = await req.json();
    const cost = parseInt(b.cost, 10);
    const markup = b.markup === "" || b.markup == null ? null : parseInt(b.markup, 10);
    if (!String(b.name || "").trim() || !Number.isFinite(cost) || cost < 0) {
      return Response.json({ error: "Nama dan harga modal wajib diisi" }, { status: 400 });
    }
    const row = {
      name: String(b.name).trim().slice(0, 120),
      category: String(b.category || "Umum").trim().slice(0, 60) || "Umum",
      description: String(b.description || "").slice(0, 1000),
      cost,
      markup: Number.isFinite(markup) ? markup : null,
      active: b.active !== false,
    };
    if (b.id) {
      await db(`products?id=eq.${Number(b.id)}`, { method: "PATCH", body: row });
    } else {
      await db("products", { method: "POST", body: row });
    }
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(req) {
  if (!isAdmin(req)) return unauthorized();
  try {
    const id = Number(new URL(req.url).searchParams.get("id"));
    await db(`products?id=eq.${id}`, { method: "DELETE" });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
