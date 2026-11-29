-- Migrasi 0003 — MinIO sebagai jalur penyimpanan utama (§4.3).
--
-- CATATAN PENTING: file ini ditulis manual, tidak murni hasil `drizzle-kit
-- generate`. Alasannya, sebagian perubahan (tabel `home_assets` dan kolom
-- `cover_cloudinary_*` pada `packages`) sudah diterapkan langsung ke database
-- produksi lewat `drizzle-kit push` pada 29 November 2026, tanpa menghasilkan
-- file migrasi. Akibatnya snapshot drizzle tertinggal dari kondisi nyata, dan
-- migrasi hasil generate akan gagal dengan "relation already exists".
--
-- Karena itu seluruh pernyataan di bawah dibuat idempoten: aman dijalankan
-- baik pada database produksi yang sudah terlanjur berubah, maupun pada
-- database kosong yang dibangun dari nol. Ini juga alasan ketentuan §7.5:
-- setiap perubahan schema.ts wajib diikuti `npm run db:generate` dan file
-- hasilnya di-commit.

-- ── home_assets ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "home_assets" (
	"key" varchar(80) PRIMARY KEY NOT NULL,
	"object_key" varchar(255),
	"cloudinary_public_id" varchar(255),
	"cloudinary_url" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint

-- Bila tabel sudah ada dari `push` sebelumnya, kolom MinIO belum tentu ada
-- dan kolom Cloudinary kemungkinan masih NOT NULL.
ALTER TABLE "home_assets" ADD COLUMN IF NOT EXISTS "object_key" varchar(255);--> statement-breakpoint
ALTER TABLE "home_assets" ALTER COLUMN "cloudinary_public_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "home_assets" ALTER COLUMN "cloudinary_url" DROP NOT NULL;--> statement-breakpoint

-- ── packages: kolom cover Cloudinary (cadangan, MinIO tetap utama) ──────────
ALTER TABLE "packages" ADD COLUMN IF NOT EXISTS "cover_cloudinary_public_id" varchar(255);--> statement-breakpoint
ALTER TABLE "packages" ADD COLUMN IF NOT EXISTS "cover_cloudinary_url" text;
