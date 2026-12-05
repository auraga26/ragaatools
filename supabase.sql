-- Jalankan sekali di Supabase: Dashboard > SQL Editor > New query > paste > Run

create table if not exists products (
  id          bigint generated always as identity primary key,
  name        text not null,
  category    text not null default 'Umum',
  description text not null default '',
  cost        integer not null,          -- harga modal dari supplier
  markup      integer,                   -- kosong = pakai DEFAULT_MARKUP
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists orders (
  id            text primary key,
  product_id    bigint references products(id) on delete set null,
  product_name  text not null,
  cost          integer not null,        -- modal saat order dibuat
  price         integer not null,        -- harga jual (modal + markup)
  unique_code   integer not null,        -- kode unik agar nominal tidak kembar
  total         integer not null,        -- yang dibayar pembeli
  buyer_contact text not null,
  buyer_note    text not null default '',
  status        text not null default 'pending',  -- pending | paid | done | cancelled
  delivery      text not null default '',         -- isi yang dikirim ke pembeli (kode/link/dll)
  created_at    timestamptz not null default now(),
  paid_at       timestamptz,
  done_at       timestamptz
);

create index if not exists orders_status_idx on orders (status, created_at desc);

-- Kunci tabel: hanya server (service key) yang bisa baca/tulis.
alter table products enable row level security;
alter table orders   enable row level security;
