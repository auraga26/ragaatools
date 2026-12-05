import { randomBytes, randomInt } from "crypto";
import { db, sellPrice, ORDER_TTL_MS } from "@/lib/db";

function newOrderId() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rand = randomBytes(4).toString("hex").toUpperCase();
  return `RT${ymd}-${rand}`;
}

// Pembeli membuat pesanan → dapat nominal unik untuk dibayar via QRIS.
export async function POST(req) {
  try {
    const { productId, contact, note } = await req.json();
    const cleanContact = String(contact || "").trim().slice(0, 60);
    const cleanNote = String(note || "").trim().slice(0, 300);
    if (!productId || cleanContact.length < 8) {
      return Response.json({ error: "Isi nomor WhatsApp yang valid" }, { status: 400 });
    }

    const [product] = await db(`products?id=eq.${Number(productId)}&active=eq.true&select=*`);
    if (!product) return Response.json({ error: "Produk tidak ditemukan" }, { status: 404 });

    const price = sellPrice(product);

    // Kode unik 1–199 yang belum dipakai pesanan pending lain dengan harga sama,
    // supaya transfer yang masuk bisa dicocokkan ke pesanan yang tepat.
    const since = new Date(Date.now() - ORDER_TTL_MS).toISOString();
    const pending = await db(`orders?status=eq.pending&created_at=gte.${since}&select=total`);
    const used = new Set(pending.map((o) => o.total));
    let unique = 0;
    for (let i = 0; i < 50; i++) {
      const c = randomInt(1, 200);
      if (!used.has(price + c)) { unique = c; break; }
    }
    if (!unique) return Response.json({ error: "Sedang ramai, coba lagi sebentar" }, { status: 503 });

    const order = {
      id: newOrderId(),
      product_id: product.id,
      product_name: product.name,
      cost: product.cost,
      price,
      unique_code: unique,
      total: price + unique,
      buyer_contact: cleanContact,
      buyer_note: cleanNote,
    };
    await db("orders", { method: "POST", body: order });
    return Response.json({ id: order.id });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
