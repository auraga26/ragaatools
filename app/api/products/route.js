import { db, sellPrice } from "@/lib/db";

// Daftar produk untuk pembeli. Harga modal TIDAK dikirim, hanya harga jual.
export async function GET() {
  try {
    const rows = await db("products?active=eq.true&select=*&order=category.asc,cost.asc");
    const products = rows.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      description: p.description,
      price: sellPrice(p),
    }));
    return Response.json({ products });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
