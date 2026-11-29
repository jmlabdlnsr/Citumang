CREATE TYPE "public"."gallery_type" AS ENUM('foto', 'video_embed');--> statement-breakpoint
CREATE TYPE "public"."reservasi_status" AS ENUM('menunggu', 'dikonfirmasi', 'dibatalkan', 'selesai');--> statement-breakpoint
CREATE TABLE "artikel_kategori" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "artikel_kategori_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"slug" varchar(120) NOT NULL,
	"nama_id" varchar(120) NOT NULL,
	"nama_en" varchar(120) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "faq" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "faq_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"pertanyaan_id" text NOT NULL,
	"pertanyaan_en" text NOT NULL,
	"jawaban_id" text NOT NULL,
	"jawaban_en" text NOT NULL,
	"urutan" integer DEFAULT 0 NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
ALTER TABLE "gallery_items" ALTER COLUMN "alt_id" SET DEFAULT '';--> statement-breakpoint
ALTER TABLE "gallery_items" ALTER COLUMN "alt_en" SET DEFAULT '';--> statement-breakpoint
ALTER TABLE "gallery_items" ALTER COLUMN "cloudinary_public_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "gallery_items" ALTER COLUMN "cloudinary_url" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "reservations" ALTER COLUMN "status" SET DEFAULT 'menunggu'::"public"."reservasi_status";--> statement-breakpoint
ALTER TABLE "reservations" ALTER COLUMN "status" SET DATA TYPE "public"."reservasi_status" USING "status"::"public"."reservasi_status";--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "kategori_id" integer;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "cover_object_key" varchar(255);--> statement-breakpoint
ALTER TABLE "gallery_items" ADD COLUMN "tipe" "gallery_type" DEFAULT 'foto' NOT NULL;--> statement-breakpoint
ALTER TABLE "gallery_items" ADD COLUMN "object_key" varchar(255);--> statement-breakpoint
ALTER TABLE "gallery_items" ADD COLUMN "embed_url" text;--> statement-breakpoint
ALTER TABLE "packages" ADD COLUMN "min_peserta" integer;--> statement-breakpoint
ALTER TABLE "packages" ADD COLUMN "maks_peserta" integer;--> statement-breakpoint
ALTER TABLE "packages" ADD COLUMN "fasilitas" jsonb;--> statement-breakpoint
ALTER TABLE "packages" ADD COLUMN "cover_object_key" varchar(255);--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "kode_reservasi" varchar(20) NOT NULL;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "guest_email" varchar(255);--> statement-breakpoint
CREATE UNIQUE INDEX "artikel_kategori_slug_idx" ON "artikel_kategori" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "faq_aktif_urutan_idx" ON "faq" USING btree ("aktif","urutan");--> statement-breakpoint
ALTER TABLE "articles" ADD CONSTRAINT "articles_kategori_id_artikel_kategori_id_fk" FOREIGN KEY ("kategori_id") REFERENCES "public"."artikel_kategori"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "articles_kategori_idx" ON "articles" USING btree ("kategori_id");--> statement-breakpoint
CREATE INDEX "articles_search_gin_idx" ON "articles" USING gin (to_tsvector('indonesian', coalesce("title_id", '') || ' ' || coalesce("excerpt_id", '')));--> statement-breakpoint
CREATE INDEX "gallery_tipe_idx" ON "gallery_items" USING btree ("tipe");--> statement-breakpoint
CREATE INDEX "reservations_visit_date_idx" ON "reservations" USING btree ("visit_date");--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_kode_reservasi_unique" UNIQUE("kode_reservasi");