# Setup Stok Bakso Gepeng Mas Her

Total waktu ±45 menit. Semua langkah dilakukan dengan akun Google Mas (Cloudflare, Supabase, dan Google Cloud memakai Gmail yang sama).

Urutannya: **A. Supabase → B. Google Login → C. Cloudflare → D. Hari pertama**

---

## A. Supabase (database)

1. Buka https://supabase.com, lalu **Sign in with Google**.
2. **New project**:
   - Name: `stok-baksogepeng`
   - Database password: buat sendiri lalu simpan.
   - Region: **Southeast Asia (Singapore)**
   - Plan: Free
3. Tunggu ±2 menit sampai proyek siap.
4. Menu kiri → **SQL Editor** → **New query**. Paste seluruh isi file [`supabase/schema.sql`](supabase/schema.sql), lalu **Run**. Hasilnya harus *Success*.
   - **Sudah pernah menjalankan schema versi lama?** Cukup jalankan file di [`supabase/migrations/`](supabase/migrations/) yang belum pernah dijalankan, berurutan nomornya (002, 003, …). Semua file aman dijalankan ulang.
5. Daftarkan diri Mas sebagai **owner** pertama. Masih di SQL Editor, jalankan (ganti Gmail-nya):

   ```sql
   insert into staff (email, name, role) values ('gmail.mas@gmail.com', 'Admin', 'owner');
   ```

   Herman nanti cukup ditambahkan dari aplikasi (menu **Staf & Akses**, peran Owner).
6. Menu kiri → **Project Settings → API**. Catat dua nilai ini:
   - **Project URL** (`https://xxxx.supabase.co`)
   - **anon public** key

## B. Login Google

### B1. Google Cloud (membuat "kunci" login Google)

1. Buka https://console.cloud.google.com, lalu buat project baru `Stok Mas Her`.
2. **APIs & Services → OAuth consent screen**:
   - User type: **External**
   - App name: `Stok Bakso Gepeng Mas Her`
   - Support email dan developer email: Gmail Mas.
   - Scopes: tidak perlu ditambah.
   - Setelah selesai, klik **Publish app**. Kalau tidak di-publish, hanya akun test yang bisa login.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   - Application type: **Web application**
   - Authorized redirect URIs: `https://xxxx.supabase.co/auth/v1/callback`. Ganti xxxx dengan Project URL dari A6.
4. Salin **Client ID** dan **Client secret**.

### B2. Sambungkan ke Supabase

1. Supabase → **Authentication → Sign In / Providers → Google** → Enable. Paste Client ID dan Client secret, lalu Save.
2. Supabase → **Authentication → URL Configuration**:
   - Site URL: `https://stokbakgepmasher.itpio.id`
   - Redirect URLs, tambahkan:
     - `https://stokbakgepmasher.itpio.id/**`
     - `http://localhost:3000/**` (untuk tes di laptop)
3. Masa login: Authentication → **Sessions**. Biarkan default. Login akan bertahan selama HP masih membuka aplikasi.

## C. Cloudflare (hosting + subdomain)

1. Di folder `app`, buat file `.env.local` (salin dari `.env.example`) dan isi:

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...(anon public key)
   ```

2. Tes di laptop dulu:

   ```powershell
   cd app; npm run dev
   ```

   Buka http://localhost:3000, lalu login dengan Gmail owner.

3. Deploy ke Cloudflare. Saat pertama kali, browser akan terbuka untuk login Cloudflare memakai Google.

   ```powershell
   cd app; npm run deploy
   ```

   Hasilnya alamat seperti `https://stok-baksogepeng.<akun>.workers.dev`.

4. Pasang subdomain: Cloudflare dashboard → **Workers & Pages** → `stok-baksogepeng` → **Settings → Domains & Routes → Add → Custom domain** → `stokbakgepmasher.itpio.id`. DNS diatur otomatis karena itpio.id sudah ada di Cloudflare.
5. Setiap ada perubahan kode, cukup jalankan `npm run deploy` lagi.

> Kunci anon Supabase memang aman berada di aplikasi web. Keamanan data dijaga oleh aturan database: staf yang tidak terdaftar tidak bisa membaca apa pun, dan angka stok tidak bisa diubah langsung.

## D. Hari pertama pakai

1. Owner login → **Menu → Staf & Akses**. Tambahkan:

   | Nama | Peran | Lokasi |
   |---|---|---|
   | Herman | Owner | – |
   | Herdy | Supervisor | – |
   | Dini | Supervisor | – |
   | Fitri | Staf Outlet | Putroagung |
   | Raysa | Staf Outlet | Putroagung |
   | (staf dapur) | Staf Dapur | Dapur Utama |
   | (staf Mealhub) | Staf Outlet | Mealhub |

2. **Menu → Pengaturan**: isi nomor WA owner untuk ACC order.
3. **Stok opname serentak** di Dapur Utama, Putroagung, dan Mealhub, dengan catatan "opname awal". Ini mengisi stok awal.
4. Minta semua staf membuka `stokbakgepmasher.itpio.id` → **Masuk dengan Google** → pasang ke layar HP.
5. File spreadsheet lama disimpan sebagai arsip saja.

## Catatan paket gratis

- **Supabase Free**: proyek dijeda kalau tidak dipakai 7 hari. Kalau dipakai setiap hari, aman. Backup dilakukan manual sebulan sekali (lihat bagian Backup data).
- **Cloudflare Workers Free**: boleh untuk usaha komersial, dengan batas jauh di atas kebutuhan 3 lokasi.

Kendala teknis: hubungi itpio.id

## Versi & revisi
Setiap perubahan dicatat di `CHANGELOG.md` dan diberi tag git (`v0.3.0`, `v0.4.0`, …). Nomor versi yang sedang online terlihat di bawah setiap halaman aplikasi.

- Lihat daftar versi: `git tag --sort=-v:refname`
- Lihat isi perubahan satu versi: `git show v0.6.0 --stat`
- Bandingkan dua versi: `git diff v0.5.0 v0.6.0`
- **Kembalikan aplikasi online ke deploy sebelumnya** (cepat, tanpa build): `npx wrangler rollback` lalu pilih versi.
- Deploy ulang versi lama dari kode: `git checkout v0.5.0` → `npm run deploy` → `git checkout main` (kembali ke versi terbaru).

## Backup data
Paket gratis Supabase tidak menyediakan backup harian yang bisa diunduh, jadi backup manual **sebulan sekali**:
supabase.com → proyek → **Table Editor** → pilih tabel (`transactions`, `orders`, `order_lines`, `daily_counts`, `opnames`, `opname_lines`, `staff`, `items`, `settings`) → **Export → CSV**, simpan di Google Drive.

## Kosongkan data transaksi (mulai dari nol)
Untuk menghapus data uji coba sebelum dipakai sungguhan. **Tidak bisa dibatalkan**, jadi backup dulu (lihat di atas).

1. Supabase → **SQL Editor** → New query → tempel seluruh isi [`supabase/tools/reset_data_transaksi.sql`](supabase/tools/reset_data_transaksi.sql) → **Run**.
2. Tabel hasil di bawah harus menunjukkan 0 untuk transaksi, dan angka staf/lokasi/barang tetap.
3. Lakukan **Stok Opname di ketiga lokasi** untuk mengisi stok awal yang benar.

| Dikosongkan | Tetap disimpan (jangan dihapus) |
|---|---|
| `transactions` (semua mutasi stok → stok jadi 0) | `staff` (owner & staf, termasuk akun developer terkunci) |
| `orders`, `order_lines` (nomor order mulai #1 lagi) | `locations` (Dapur Utama, Putroagung, Mealhub) |
| `opnames`, `opname_lines` | `items` (daftar barang & satuan) |
| `daily_counts` (sisa harian & pemakaian) | `item_minimums` (stok minimum per lokasi) |
| | `settings` (nomor WA & email owner) |

Akun login Google (Supabase → Authentication → Users) tidak tersentuh. Jangan dihapus dari sana, karena staf harus login ulang dan bisa dianggap belum terdaftar.
