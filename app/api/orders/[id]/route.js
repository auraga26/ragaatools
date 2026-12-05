import { db, effectiveStatus, ORDER_TTL_MS } from "@/lib/db";
import { makeDynamicQris } from "@/lib/qris";

// Status pesanan untuk pembeli. ID pesanan berfungsi sebagai "kunci" — jangan dibagikan.
export async function GET(_req, { params }) {
  try {
    const { id } = await params;
    if (!/^RT\d{6}-[0-9A-F]{8}$/.test(id)) {
      return Response.json({ error: "Nomor pesanan tidak valid" }, { status: 400 });
    }
    const [o] = await db(`orders?id=eq.${id}&select=*`);
    if (!o) return Response.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });

    const status = effectiveStatus(o);
    let qris = null;
    if (status === "pending") {
      if (!process.env.QRIS_STATIC) throw new Error("QRIS_STATIC belum diisi");
      qris = makeDynamicQris(process.env.QRIS_STATIC, o.total);
    }

    return Response.json({
      id: o.id,
      productName: o.product_name,
      price: o.price,
      uniqueCode: o.unique_code,
      total: o.total,
      status,
      createdAt: o.created_at,
      expiresAt: new Date(new Date(o.created_at).getTime() + ORDER_TTL_MS).toISOString(),
      qris,
      delivery: status === "done" ? o.delivery : "",
    });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
