"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CekPesanan() {
  const router = useRouter();
  const [id, setId] = useState("");
  return (
    <form
      className="card pay"
      onSubmit={(e) => { e.preventDefault(); if (id.trim()) router.push(`/order/${id.trim().toUpperCase()}`); }}
    >
      <h2 style={{ marginTop: 0 }}>Cek Pesanan</h2>
      <p className="muted small">Masukkan nomor pesanan (contoh: RT261205-1A2B3C4D).</p>
      <input placeholder="Nomor pesanan" value={id} onChange={(e) => setId(e.target.value)} />
      <button className="btn block mt">Cek</button>
    </form>
  );
}
