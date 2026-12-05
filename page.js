"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import QRCode from "qrcode";

const rp = (n) => "Rp" + Number(n).toLocaleString("id-ID");
const ADMIN_WA = process.env.NEXT_PUBLIC_ADMIN_WA || "";
const LABEL = {
  pending: "Menunggu pembayaran",
  paid: "Pembayaran diterima — sedang diproses",
  done: "Selesai",
  expired: "Kedaluwarsa",
  cancelled: "Dibatalkan",
};

export default function OrderPage() {
  const { id } = useParams();
  const [o, setO] = useState(null);
  const [err, setErr] = useState("");
  const [qrImg, setQrImg] = useState("");
  const [left, setLeft] = useState(0);
  const [copied, setCopied] = useState(false);

  // Ambil status tiap 5 detik sampai pesanan selesai/kedaluwarsa.
  useEffect(() => {
    let stop = false;
    async function load() {
      try {
        const r = await fetch(`/api/orders/${id}`, { cache: "no-store" });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        if (!stop) setO(d);
        return d.status;
      } catch (e) {
        if (!stop) setErr(e.message || "Gagal memuat pesanan");
        return "error";
      }
    }
    let timer;
    (async function loop() {
      const s = await load();
      if (!stop && (s === "pending" || s === "paid")) timer = setTimeout(loop, 5000);
    })();
    return () => { stop = true; clearTimeout(timer); };
  }, [id]);

  useEffect(() => {
    if (o?.qris) QRCode.toDataURL(o.qris, { width: 520, margin: 1 }).then(setQrImg);
    else setQrImg("");
  }, [o?.qris]);

  useEffect(() => {
    if (!o || o.status !== "pending") return;
    const tick = () => setLeft(Math.max(0, new Date(o.expiresAt).getTime() - Date.now()));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [o]);

  if (err) return <div className="card pay"><p className="err">{err}</p><a className="btn mt" href="/">Kembali</a></div>;
  if (!o) return <p className="muted">Memuat pesanan…</p>;

  const mm = String(Math.floor(left / 60000)).padStart(2, "0");
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");
  const waText = encodeURIComponent(`Halo admin, saya sudah bayar pesanan ${o.id} (${o.productName}) sebesar ${rp(o.total)}.`);

  async function copyId() {
    try { await navigator.clipboard.writeText(o.id); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {}
  }

  return (
    <div className="card pay">
      <div className="small muted">Nomor pesanan</div>
      <div className="mono" style={{ fontSize: 15, cursor: "pointer" }} onClick={copyId}>
        {o.id} {copied ? "✓ tersalin" : "⧉"}
      </div>
      <p className="small muted">Simpan nomor ini untuk cek pesanan nanti.</p>

      <h3 style={{ margin: "14px 0 4px" }}>{o.productName}</h3>
      <span className={`badge b-${o.status}`}>{LABEL[o.status]}</span>

      {o.status === "pending" && (
        <>
          <div>{qrImg ? <div className="qrbox"><img src={qrImg} alt="QRIS" /></div> : <p className="muted">Membuat QR…</p>}</div>
          <div className="small muted">Total bayar</div>
          <div className="total">
            {rp(o.total).slice(0, -3)}
            <span className="uc">{rp(o.total).slice(-3)}</span>
          </div>
          <p className="small muted">
            Termasuk kode unik <b style={{ color: "var(--warn)" }}>{o.uniqueCode}</b>. Bayar <b>tepat</b> sesuai nominal agar pesanan cepat terkonfirmasi.
          </p>
          <p>Berlaku <span className="timer">{mm}:{ss}</span></p>
          <ol className="steps">
            <li>Buka DANA / OVO / GoPay / ShopeePay / m-banking.</li>
            <li>Pilih Scan / Bayar QRIS, lalu scan kode di atas (atau screenshot & upload dari galeri).</li>
            <li>Pastikan nominal sama persis, lalu bayar.</li>
            <li>Halaman ini akan berubah otomatis setelah pembayaran dikonfirmasi admin.</li>
          </ol>
          {ADMIN_WA && (
            <a className="btn ok block mt" target="_blank" rel="noreferrer" href={`https://wa.me/${ADMIN_WA}?text=${waText}`}>
              Sudah bayar? Konfirmasi via WhatsApp
            </a>
          )}
        </>
      )}

      {o.status === "paid" && (
        <p className="mt">Pembayaran <b>{rp(o.total)}</b> sudah diterima. Pesananmu sedang diproses admin, biasanya beberapa menit. Halaman ini akan diperbarui otomatis.</p>
      )}

      {o.status === "done" && (
        <>
          <p className="mt">Pesanan selesai! Berikut detail pesananmu:</p>
          <div className="delivery">{o.delivery || "(Detail dikirim admin lewat WhatsApp)"}</div>
        </>
      )}

      {o.status === "expired" && (
        <>
          <p className="mt">Waktu pembayaran habis. Jika kamu <b>sudah terlanjur membayar</b>, hubungi admin dengan menyertakan nomor pesanan dan bukti transfer.</p>
          {ADMIN_WA && <a className="btn ok block" target="_blank" rel="noreferrer" href={`https://wa.me/${ADMIN_WA}?text=${waText}`}>Hubungi Admin</a>}
          <a className="btn ghost block mt" href="/">Pesan ulang</a>
        </>
      )}

      {o.status === "cancelled" && <a className="btn ghost block mt" href="/">Kembali ke produk</a>}
    </div>
  );
}
