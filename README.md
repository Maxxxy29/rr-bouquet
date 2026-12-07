# RR Bouquett — Katalog & CMS Toko Buket

Website katalog **RR Bouquett** dibangun dengan React, TypeScript, Vite, Tailwind CSS, dan **Supabase** sebagai backend (Database, Storage, dan Admin Auth), siap di-host di **Render** melalui **GitHub**.

- **Frontend Publik (`/`, `/produk`, `/tentang-kami`, `/kontak`)**: Bebas diakses pengunjung tanpa login. Pemesanan terhubung langsung ke WhatsApp.
- **Dashboard Admin (`/admin`)**: Dilindungi login **Supabase Auth** (email & password admin) serta kebijakan **Row Level Security (RLS)** di database dan storage.

---

## 1. Setup Supabase (Backend, Database, Storage & Auth)

1. Buka project Anda di [Supabase](https://supabase.com).
2. Masuk ke **SQL Editor**, salin dan jalankan seluruh isi file [`supabase/schema.sql`](./supabase/schema.sql).
   - Script ini aman dijalankan ulang (idempotent).
   - Membuat tabel `products`, `store_settings`, bucket storage `bouquets`, dan membatasi operasi tulis (`INSERT`, `UPDATE`, `DELETE`) hanya untuk admin yang login.
3. Buat akun admin:
   - Buka **Authentication -> Users -> Add user -> Create new user**.
   - Masukkan email dan password admin Anda (centang *Auto Confirm User*).
4. Matikan pendaftaran publik:
   - Buka **Authentication -> Sign In / Providers** (atau **User Signups**).
   - Nonaktifkan **Allow new users to sign up** agar tidak ada orang luar yang dapat membuat akun admin.
5. Ambil kredensial API di **Project Settings -> API**:
   - `Project URL` -> `VITE_SUPABASE_URL`
   - `anon` / `publishable` key -> `VITE_SUPABASE_ANON_KEY`

---

## 2. Jalankan di Lokal

```bash
npm install
cp .env.example .env
# Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di .env
npm run dev
```

---

## 3. Push ke GitHub & Deploy ke Render

1. Commit dan push perubahan ke repository GitHub (`main`):
   ```bash
   git add .
   git commit -m "Setup admin auth, store settings, and Render deployment"
   git push origin main
   ```
2. Di dashboard [Render](https://render.com):
   - **Cara Otomatis (Blueprint)**: Pilih **New -> Blueprint**, pilih repo GitHub Anda — Render akan membaca [`render.yaml`](./render.yaml) secara otomatis.
   - **Cara Manual (Static Site)**: Pilih **New -> Static Site**, hubungkan repo GitHub Anda, lalu atur:
     - **Build Command**: `npm ci && npm run build`
     - **Publish Directory**: `dist`
     - **Redirects/Rewrites**: Source `/*`, Destination `/index.html`, Action `Rewrite`
3. Tambahkan **Environment Variables** di Render:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Trigger deploy dan buka `/admin` untuk login sebagai admin.
