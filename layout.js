import "./globals.css";

const STORE = process.env.NEXT_PUBLIC_STORE_NAME || "RagaTools";

export const metadata = {
  title: `${STORE} — Produk Digital Instan`,
  description: `Belanja produk digital di ${STORE}, bayar pakai QRIS (DANA, OVO, GoPay, ShopeePay, m-banking).`,
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>
        <header className="topbar">
          <a href="/" className="brand">
            <span className="logo">R</span>
            {STORE}
          </a>
          <nav>
            <a href="/">Produk</a>
            <a href="/cek">Cek Pesanan</a>
          </nav>
        </header>
        <main className="wrap">{children}</main>
        <footer className="foot">
          © {new Date().getFullYear()} {STORE} · Pembayaran QRIS: DANA, OVO, GoPay, ShopeePay & m-banking
        </footer>
      </body>
    </html>
  );
}
