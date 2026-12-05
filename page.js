"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

const rp = (n) => "Rp" + Number(n).toLocaleString("id-ID");

function loadRecent() {
  try { return JSON.parse(localStorage.getItem("rt_recent") || "[]"); } catch { return []; }
}
function saveRecent(id) {
  try {
    const list = [id, ...loadRecent().filter((x) => x !== id)].slice(0, 5);
    localStorage.setItem("rt_recent", JSON.stringify(list));
  } catch {}
}

export default function Home() {
  const router = useRouter();
  const [products, setProducts] = useState(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState(null);
  const [contact, setContact] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState("");
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    setRecent(loadRecent());
    fetch("/api/products")
      .then((r) => r.json())
      .then((d) => (d.error ? setError(d.error) : setProducts(d.products)))
      .catch(() => setError("Gagal memuat produk"));
  }, []);

  const grouped = useMemo(() => {
    const list = (products || []).filter((p) =>
      (p.name + " " + p.category).toLowerCase().includes(q.toLowerCase())
    );
    return list.reduce((acc, p) => ((acc[p.category] ||= []).push(p), acc), {});
  }, [products, q]);

  async function checkout(e) {
    e.preventDefault();
    setBusy(true);
    setFormErr("");
    try {
      const r = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: picked.id, contact, note }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Gagal membuat pesanan");
      saveRecent(d.id);
      router.push(`/order/${d.id}`);
    } catch (err) {
      setFormErr(err.message);
      setBusy(false);
    }
  }

  return (
    <>
      <section className="hero">
        <h1>Produk digital, proses cepat ⚡</h1>
        <p>Pilih produk, bayar pakai QRIS (DANA, OVO, GoPay, ShopeePay, m-banking), lalu pantau pesananmu.</p>
      </section>

      {recent.length > 0 && (
        <div className="card mt small">
          <b>Pesanan terakhirmu:</b>{" "}
          {recent.map((id) => (
            <a key={id} href={`/order/${id}`} className="mono" style={{ marginRight: 10, color: "var(--accent)" }}>{id}</a>
          ))}
        </div>
      )}

      <input className="search" placeholder="Cari produk…" value={q} onChange={(e) => setQ(e.target.value)} />

      {error && <p className="err">{error}</p>}
      {!products && !error && <p className="muted mt">Memuat produk…</p>}
      {products && Object.keys(grouped).length === 0 && <p className="muted mt">Produk tidak ditemukan.</p>}

      {Object.entries(grouped).map(([cat, items]) => (
        <section key={cat}>
          <h2 className="cat">{cat}</h2>
          <div className="grid">
            {items.map((p) => (
              <div key={p.id} className="card product" onClick={() => { setPicked(p); setFormErr(""); }}>
                <div className="name">{p.name}</div>
                <div className="desc">{p.description}</div>
                <div className="price">{rp(p.price)}</div>
              </div>
            ))}
          </div>
        </section>
      ))}

      {picked && (
        <div className="modal-bg" onClick={() => !busy && setPicked(null)}>
          <form className="card modal" onClick={(e) => e.stopPropagation()} onSubmit={checkout}>
            <h3>{picked.name}</h3>
            <div className="price" style={{ color: "var(--accent)", fontWeight: 700 }}>{rp(picked.price)}</div>
            <label>Nomor WhatsApp (untuk info pesanan)</label>
            <input required inputMode="tel" placeholder="08xxxxxxxxxx" value={contact} onChange={(e) => setContact(e.target.value)} />
            <label>Catatan (ID game / email / keterangan lain)</label>
            <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
            {formErr && <p className="err">{formErr}</p>}
            <div className="row mt">
              <button type="button" className="btn ghost" onClick={() => setPicked(null)} disabled={busy}>Batal</button>
              <button className="btn" disabled={busy}>{busy ? "Memproses…" : "Lanjut Bayar"}</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
