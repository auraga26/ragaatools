"use client";
import { useCallback, useEffect, useMemo, useState } from "react";

const rp = (n) => "Rp" + Number(n || 0).toLocaleString("id-ID");
const fmtTime = (t) => new Date(t).toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
const LABEL = { pending: "Menunggu", paid: "Lunas", done: "Selesai", expired: "Kedaluwarsa", cancelled: "Batal" };
const EMPTY = { id: null, name: "", category: "", description: "", cost: "", markup: "", active: true };

function getKey() { try { return sessionStorage.getItem("rt_admin") || ""; } catch { return ""; } }
function setKeyStore(k) { try { k ? sessionStorage.setItem("rt_admin", k) : sessionStorage.removeItem("rt_admin"); } catch {} }

export default function Admin() {
  const [key, setKey] = useState("");
  const [pw, setPw] = useState("");
  const [tab, setTab] = useState("orders");
  const [filter, setFilter] = useState("aktif");
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [defMarkup, setDefMarkup] = useState(1000);
  const [form, setForm] = useState(EMPTY);
  const [err, setErr] = useState("");

  useEffect(() => setKey(getKey()), []);

  const api = useCallback(async (path, opts = {}) => {
    const r = await fetch(path, {
      ...opts,
      headers: { "Content-Type": "application/json", "x-admin-key": key, ...(opts.headers || {}) },
    });
    const d = await r.json();
    if (r.status === 401) { setKey(""); setKeyStore(""); throw new Error("Password salah"); }
    if (!r.ok) throw new Error(d.error || "Gagal");
    return d;
  }, [key]);

  const refresh = useCallback(async () => {
    if (!key) return;
    try {
      const [o, p] = await Promise.all([api("/api/admin/orders"), api("/api/admin/products")]);
      setOrders(o.orders);
      setProducts(p.products);
      setDefMarkup(p.defaultMarkup);
      setErr("");
    } catch (e) { setErr(e.message); }
  }, [key, api]);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 15000); // cek pesanan baru tiap 15 detik
    return () => clearInterval(t);
  }, [refresh]);

  const stats = useMemo(() => {
    const today = new Date().toDateString();
    const sold = orders.filter((o) => ["paid", "done"].includes(o.status) && new Date(o.paid_at || o.created_at).toDateString() === today);
    const allSold = orders.filter((o) => ["paid", "done"].includes(o.status));
    return {
      waiting: orders.filter((o) => o.status === "pending").length,
      toProcess: orders.filter((o) => o.status === "paid").length,
      omzet: sold.reduce((s, o) => s + o.total, 0),
      profit: sold.reduce((s, o) => s + (o.total - o.cost), 0),
      profitAll: allSold.reduce((s, o) => s + (o.total - o.cost), 0),
      count: sold.length,
    };
  }, [orders]);

  const shown = orders.filter((o) =>
    filter === "aktif" ? ["pending", "paid"].includes(o.status) : filter === "semua" ? true : o.status === filter
  );

  async function setStatus(o, status) {
    let delivery = "";
    if (status === "done") {
      const v = window.prompt(`Isi yang dikirim ke pembeli untuk ${o.id}\n(kode, link, akun, dll — boleh kosong jika dikirim via WA):`, "");
      if (v === null) return;
      delivery = v;
    }
    if (status === "cancelled" && !window.confirm(`Batalkan pesanan ${o.id}?`)) return;
    try { await api("/api/admin/orders", { method: "PATCH", body: JSON.stringify({ id: o.id, status, delivery }) }); refresh(); }
    catch (e) { alert(e.message); }
  }

  async function saveProduct(e) {
    e.preventDefault();
    try {
      await api("/api/admin/products", { method: "POST", body: JSON.stringify(form) });
      setForm(EMPTY);
      refresh();
    } catch (e2) { alert(e2.message); }
  }

  async function delProduct(p) {
    if (!window.confirm(`Hapus produk "${p.name}"?`)) return;
    try { await api(`/api/admin/products?id=${p.id}`, { method: "DELETE" }); refresh(); } catch (e) { alert(e.message); }
  }

  async function toggleProduct(p) {
    try { await api("/api/admin/products", { method: "POST", body: JSON.stringify({ ...p, active: !p.active }) }); refresh(); }
    catch (e) { alert(e.message); }
  }

  if (!key) {
    return (
      <form className="card pay" onSubmit={(e) => { e.preventDefault(); setKeyStore(pw); setKey(pw); }}>
        <h2 style={{ marginTop: 0 }}>Login Admin</h2>
        {err && <p className="err">{err}</p>}
        <input type="password" placeholder="Password admin" value={pw} onChange={(e) => setPw(e.target.value)} />
        <button className="btn block mt">Masuk</button>
      </form>
    );
  }

  const markupPreview = form.markup === "" ? defMarkup : Number(form.markup) || 0;

  return (
    <>
      <div className="row" style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>Panel Admin</h2>
        <button className="btn ghost sm" onClick={() => { setKeyStore(""); setKey(""); }}>Keluar</button>
      </div>
      {err && <p className="err">{err}</p>}

      <div className="stats">
        <div className="card stat"><div className="small muted">Perlu diproses</div><div className="v" style={{ color: "var(--accent)" }}>{stats.toProcess}</div></div>
        <div className="card stat"><div className="small muted">Menunggu bayar</div><div className="v" style={{ color: "var(--warn)" }}>{stats.waiting}</div></div>
        <div className="card stat"><div className="small muted">Omzet hari ini ({stats.count} trx)</div><div className="v">{rp(stats.omzet)}</div></div>
        <div className="card stat"><div className="small muted">Untung hari ini</div><div className="v" style={{ color: "var(--ok)" }}>{rp(stats.profit)}</div></div>
        <div className="card stat"><div className="small muted">Untung total (300 trx terakhir)</div><div className="v" style={{ color: "var(--ok)" }}>{rp(stats.profitAll)}</div></div>
      </div>

      <div className="tabs">
        <button className={tab === "orders" ? "on" : ""} onClick={() => setTab("orders")}>Pesanan</button>
        <button className={tab === "products" ? "on" : ""} onClick={() => setTab("products")}>Produk & Harga</button>
      </div>

      {tab === "orders" && (
        <div className="card">
          <div className="tabs">
            {["aktif", "pending", "paid", "done", "expired", "cancelled", "semua"].map((f) => (
              <button key={f} className={filter === f ? "on" : ""} onClick={() => setFilter(f)}>
                {f === "aktif" ? "Aktif" : f === "semua" ? "Semua" : LABEL[f]}
              </button>
            ))}
          </div>
          <p className="small muted">
            Alur: cek mutasi QRIS → kalau nominal <b>sama persis</b> dengan "Total", klik <b>Lunas</b> → pesan ke supplier → klik <b>Selesai</b> & isi detail untuk pembeli.
          </p>
          <div className="scroll">
            <table className="table">
              <thead><tr><th>Waktu</th><th>Pesanan</th><th>Pembeli</th><th>Total</th><th>Untung</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {shown.length === 0 && <tr><td colSpan={7} className="muted">Tidak ada pesanan.</td></tr>}
                {shown.map((o) => (
                  <tr key={o.id}>
                    <td className="small">{fmtTime(o.created_at)}</td>
                    <td><div>{o.product_name}</div><div className="mono muted">{o.id}</div></td>
                    <td className="small">
                      <a style={{ color: "var(--accent)" }} target="_blank" rel="noreferrer"
                         href={`https://wa.me/${o.buyer_contact.replace(/\D/g, "").replace(/^0/, "62")}`}>{o.buyer_contact}</a>
                      {o.buyer_note && <div className="muted" style={{ whiteSpace: "pre-wrap" }}>{o.buyer_note}</div>}
                    </td>
                    <td><b>{rp(o.total)}</b><div className="small muted">modal {rp(o.cost)}</div></td>
                    <td style={{ color: "var(--ok)" }}>{rp(o.total - o.cost)}</td>
                    <td><span className={`badge b-${o.status}`}>{LABEL[o.status]}</span></td>
                    <td>
                      <div className="actions">
                        {(o.status === "pending" || o.status === "expired") && <button className="btn sm" onClick={() => setStatus(o, "paid")}>Lunas</button>}
                        {o.status === "paid" && <button className="btn ok sm" onClick={() => setStatus(o, "done")}>Selesai</button>}
                        {["pending", "paid", "expired"].includes(o.status) && <button className="btn bad sm" onClick={() => setStatus(o, "cancelled")}>Batal</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "products" && (
        <>
          <form className="card" onSubmit={saveProduct}>
            <h3 style={{ margin: 0 }}>{form.id ? "Edit produk" : "Tambah produk"}</h3>
            <div className="form2">
              <div><label>Nama produk</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div><label>Kategori</label><input placeholder="Umum" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
              <div><label>Harga modal (dari supplier)</label><input required type="number" min="0" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} /></div>
              <div><label>Untung / markup (kosong = default {rp(defMarkup)})</label><input type="number" min="0" value={form.markup ?? ""} onChange={(e) => setForm({ ...form, markup: e.target.value })} /></div>
            </div>
            <label>Deskripsi</label>
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <p className="small muted">
              Harga jual ke pembeli: <b style={{ color: "var(--accent)" }}>{rp((Number(form.cost) || 0) + markupPreview)}</b>
              {" "}(modal {rp(form.cost)} + untung {rp(markupPreview)})
            </p>
            <div className="row">
              {form.id ? <button type="button" className="btn ghost" onClick={() => setForm(EMPTY)}>Batal edit</button> : <span />}
              <button className="btn">{form.id ? "Simpan perubahan" : "Tambah produk"}</button>
            </div>
          </form>

          <div className="card mt scroll">
            <table className="table">
              <thead><tr><th>Produk</th><th>Modal</th><th>Untung</th><th>Harga jual</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {products.length === 0 && <tr><td colSpan={6} className="muted">Belum ada produk.</td></tr>}
                {products.map((p) => {
                  const m = p.markup ?? defMarkup;
                  return (
                    <tr key={p.id}>
                      <td><div>{p.name}</div><div className="small muted">{p.category}</div></td>
                      <td>{rp(p.cost)}</td>
                      <td style={{ color: "var(--ok)" }}>{rp(m)}{p.markup == null && <span className="small muted"> (default)</span>}</td>
                      <td><b>{rp(p.cost + m)}</b></td>
                      <td><button className={`badge ${p.active ? "b-done" : "b-cancelled"}`} style={{ border: 0 }} onClick={() => toggleProduct(p)}>{p.active ? "Aktif" : "Nonaktif"}</button></td>
                      <td>
                        <div className="actions">
                          <button className="btn ghost sm" onClick={() => { setForm({ ...p, markup: p.markup ?? "" }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button>
                          <button className="btn bad sm" onClick={() => delProduct(p)}>Hapus</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
