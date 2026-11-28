# Citumang

Prototipe beranda destinasi wisata Citumang dalam bahasa Indonesia dan Inggris,
dengan Next.js 16, React 19,
TypeScript, App Router, Tailwind CSS 4, dan ESLint. Desain menggunakan hero
fotografis sinematik, nuansa hijau hutan, aksen jingga, dan tata letak editorial.

## Menjalankan

Gunakan Node.js 24.22.1, kemudian:

```bash
npm install
npm run dev
```

Buka http://localhost:3000. Halaman akan diarahkan ke `/id`; gunakan `/en`
untuk bahasa Inggris. Di PowerShell yang memblokir npm.ps1, gunakan
`npm.cmd run dev`. Hentikan server dengan Ctrl+C.

## Pemeriksaan dan produksi

```bash
npm run lint
npm run typecheck
npm run build
npm start
```

Font disimpan lokal; build tidak memerlukan Google Fonts.
`npm run build` juga memeriksa TypeScript.

## PostgreSQL Lokal

Docker Desktop dibutuhkan untuk menjalankan database lokal.

```powershell
docker compose up -d
docker compose ps
docker compose logs postgres
```

Salin `.env.example` menjadi `.env.local` jika koneksi database digunakan
oleh aplikasi Next.js:

```powershell
Copy-Item .env.example .env.local
```

Kredensial lokal:

- Database: `citumang`
- User: `citumang`
- Password: `citumang-local`
- Host: `localhost`
- Port: `5432`

Data PostgreSQL disimpan pada Docker volume `citumang-postgres-data` sehingga
tetap tersedia saat container di-restart atau dibuat ulang.

## Produksi di Proxmox (3 CT)

`compose.production.yaml` hanya menjalankan aplikasi web. PostgreSQL tetap
berjalan di DB CT, sedangkan Proxy CT meneruskan domain dan HTTPS ke port `3000`
di Web CT. Jangan gunakan `compose.yaml` lokal untuk deployment ini karena file
tersebut menjalankan PostgreSQL baru.

Di Web CT, clone repository lalu siapkan environment production:

```bash
cp .env.example .env.production
```

Edit `.env.production`:

- Arahkan `DATABASE_URL` ke IP privat DB CT, misalnya
  `postgresql://<user>:<password>@<IP-DB-CT>:5432/<database>`. URL-encode
  karakter khusus pada password.
- Buat `ADMIN_SESSION_SECRET` acak dan panjang.
- Isi kredensial Cloudinary serta email dan password admin seed yang kuat.

Jangan commit `.env.production`. Pastikan PostgreSQL mengizinkan koneksi hanya
dari Web CT dan firewall hanya mengizinkan Proxy CT mengakses port aplikasi
`3000`.

Backup database sebelum menjalankan `db:push`. Jalankan perintah schema saat
pertama kali deploy atau setelah perubahan schema; jalankan seed admin sekali
saja karena seed dapat memperbarui password akun yang cocok:

```bash
docker compose -f compose.production.yaml run --rm schema
docker compose -f compose.production.yaml run --rm schema npx tsx scripts/seed-admin.ts
docker compose -f compose.production.yaml up -d --build app
docker compose -f compose.production.yaml ps
curl -f http://127.0.0.1:3000/api/health
```

Atur upstream Proxy CT ke `http://<IP-Web-CT>:3000`. Jika proxy membatasi ukuran
request, izinkan setidaknya 6 MB agar unggahan foto admin berhasil. File
`.env.production` dikecualikan dari image Docker.

## Database Schema

Drizzle ORM digunakan untuk schema dan migration PostgreSQL.

```powershell
npm.cmd run db:generate
npm.cmd run db:push
npm.cmd run db:studio
```

Tabel aplikasi mencakup pengguna admin, paket wisata, harga, galeri aset
Cloudinary, artikel bilingual, FAQ, dan aset beranda. Tabel reservasi lama
dipertahankan di database, tetapi tidak lagi digunakan aplikasi.

## Login Admin Lokal

Setelah PostgreSQL aktif, buat akun admin awal:

```powershell
Copy-Item .env.example .env.local
npm.cmd run db:seed
npm.cmd run dev
```

Buka `http://localhost:3000/admin/login`.

Sebelum menjalankan seed, isi `ADMIN_SEED_EMAIL` dengan alamat email yang Anda
miliki (Gmail atau domain email publik) dan atur `ADMIN_SEED_PASSWORD` pada
`.env.local`. Jika database masih memakai akun lama `admin@citumang.local`,
seed akan mengganti emailnya tanpa mengubah kata sandi yang sudah ada. Isi tiga
nilai Cloudinary pada `.env.local` sebelum mengunggah foto.

## Aset beranda dan Cloudinary

Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, dan
`CLOUDINARY_API_SECRET` di `.env.local`, lalu restart server. Dari dashboard
admin, buka **Aset Beranda** untuk mengunggah tiga foto slideshow hero, foto
profil, dan foto destinasi. Gambar paket, galeri, dan cover artikel juga dapat
diunggah atau diganti dari halaman admin masing-masing. File gambar maksimal
5 MB.

Jika ada perubahan schema database, jalankan `npm run db:push`. Foto bawaan
lokal tetap menjadi fallback untuk slot beranda yang belum diganti.

## Isi Beranda

- Profil usaha dan jasa Citumang.
- Paket wisata dengan dialog penjelasan.
- Galeri foto, artikel, dan informasi kunjungan.
- Navbar dengan navigasi antarbagian dan menu mobile, hero slideshow tiga foto
  dengan pesan dan CTA utama, tombol WhatsApp melayang, serta footer.

Beranda menggabungkan teks bawaan dan konten dari PostgreSQL. Paket, galeri,
artikel, FAQ, serta aset gambar dapat dikelola dari dashboard admin.
Beranda menampilkan ringkasan maksimal tiga paket, foto galeri, dan artikel.
Daftar lengkap tersedia di `/[lang]/paket-wisata`, `/[lang]/galeri`, dan
`/[lang]/artikel` (contoh: `/id/paket-wisata`).

## Bahasa

Beranda tersedia di `/id` dan `/en`, dengan Bahasa Indonesia sebagai bahasa
default pada `/`. Pemilih bahasa di navbar mempertahankan bagian halaman yang
sedang dibuka. Teks, metadata, konten artikel, dan informasi kunjungan tersedia
dalam kedua bahasa. Paket wisata, galeri, dan artikel memiliki halaman daftar
khusus.

## WhatsApp dan kontak

Tidak ada formulir atau pengelolaan reservasi di situs. Tombol tanya paket,
kontak, dan ajakan bertindak membuka WhatsApp secara langsung; pesan tidak
dikirim atau disimpan oleh server situs.

Pastikan nomor WhatsApp dan alamat lokasi di `src/lib/site.ts` sesuai informasi
resmi:

1. Buka `src/lib/site.ts`.
2. Isi `site.whatsappNumber` dengan nomor resmi format internasional, hanya
   angka dan diawali kode negara (62 untuk Indonesia).
3. Sesuaikan `phoneDisplay` dan lokasi dalam kedua bahasa.
4. Restart server agar perubahan konfigurasi dimuat.

Unggah aset foto melalui dashboard **Aset Beranda**, Galeri, Paket & Harga, dan
Artikel. Foto bawaan lokal hanya digunakan sebagai fallback sampai diganti.

## Struktur

- `src/app/route.ts`: mengarahkan `/` ke `/id`.
- `src/app/[lang]/page.tsx`: beranda dan metadata per bahasa.
- `src/app/[lang]/layout.tsx`: font lokal dan atribut bahasa dokumen.
- `src/app/globals.css`: import Tailwind, token desain, dan reset global.
- Styling komponen menggunakan utility class Tailwind di JSX.
- `src/components/home-page.tsx`: komponen Beranda dan interaksi.
- `src/components/icon.tsx`: logo dan ikon SVG.
- `src/lib/messages.ts`: teks, konten, dan metadata Bahasa Indonesia/Inggris.
- `src/lib/site.ts`: kontak dan konfigurasi situs.
- `src/app/fonts/`: font lokal dan berkas lisensinya.

## Aksesibilitas

Navigasi keyboard, skip link, label ikon, focus-visible, dialog native dengan
Escape dan pengembalian fokus, validasi inline, serta reduced-motion tersedia.
Kontrol tanggal memakai date picker bawaan browser; perhitungan tanggal kunjungan
menggunakan zona Asia/Jakarta. Tidak ada slider yang bergerak otomatis.
