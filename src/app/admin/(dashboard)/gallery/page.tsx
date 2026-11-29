import Image from "next/image";
import { asc } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";
import { galleryItems } from "@/db/schema";
import {
  createGalleryItem,
  deleteGalleryItem,
  updateGalleryImage,
} from "@/app/admin/actions";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { isUnoptimizedImageUrl, resolveMediaUrl } from "@/lib/home-assets";

export default async function GalleryPage() {
  await connection();
  const rows = await db
    .select()
    .from(galleryItems)
    .orderBy(asc(galleryItems.sortOrder), asc(galleryItems.id));

  const cloudinaryReady = isCloudinaryConfigured();

  return (
    <div>
      <header className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#d87842]">Media</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-[-1.2px]">Galeri</h1>
        {!cloudinaryReady && (
          <p className="mt-2 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2 text-xs text-amber-800">
            Cloudinary belum dikonfigurasi. Isi CLOUDINARY_CLOUD_NAME,
            CLOUDINARY_API_KEY, dan CLOUDINARY_API_SECRET di .env.local, lalu
            mulai ulang server.
          </p>
        )}
      </header>

      <section className="mb-6 rounded-2xl border border-[#e2e6df] bg-white p-5">
        <h2 className="mb-5 text-[16px] font-extrabold">Unggah foto</h2>
        <form action={createGalleryItem} className="grid gap-4 md:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_1fr_1.3fr]">
          <TextField label="Judul Indonesia" name="titleId" />
          <TextField label="Judul Inggris" name="titleEn" />
          <TextField label="Alt Indonesia" name="altId" />
          <TextField label="Alt Inggris" name="altEn" />
          <div>
            <label className="mb-2 block text-xs font-bold" htmlFor="file">File gambar</label>
            <input id="file" name="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" required disabled={!cloudinaryReady} className="block h-11 w-full text-xs file:mr-3 file:h-11 file:border-0 file:bg-[#17362d] file:px-4 file:text-xs file:font-bold file:text-white disabled:opacity-50" />
          </div>
          <button disabled={!cloudinaryReady} className="h-11 rounded-xl bg-[#d87842] text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50 md:col-span-2 xl:col-span-5">
            Unggah ke Cloudinary
          </button>
        </form>
      </section>

      {rows.length ? (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((item) => {
            const imgSrc = resolveMediaUrl(item.objectKey, item.cloudinaryUrl, item.localUrl);

            return (
              <article key={item.id} className="overflow-hidden rounded-2xl border border-[#e2e6df] bg-white">
                <div className="relative aspect-[4/3] bg-[#edf0ea]">
                  {imgSrc ? <Image src={imgSrc} alt={item.altId} fill unoptimized={isUnoptimizedImageUrl(imgSrc)} sizes="(max-width: 700px) 100vw, 400px" className="object-cover" /> : null}
                </div>
                <div className="flex items-start justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{item.titleId}</p>
                    <p className="truncate text-[10px] text-[#68736d]">
                      {item.cloudinaryPublicId ?? (item.localUrl ? "lokal" : "—")}
                    </p>
                  </div>
                </div>
                <div className="flex items-end gap-3 px-4 pb-4">
                  <form action={updateGalleryImage} className="min-w-0 flex-1">
                    <input type="hidden" name="id" value={item.id} />
                    <label className="mb-2 block text-[10px] font-bold" htmlFor={`replace-${item.id}`}>Ganti foto</label>
                    <input id={`replace-${item.id}`} name="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" required disabled={!cloudinaryReady} className="block w-full text-[10px] disabled:opacity-50" />
                    <button disabled={!cloudinaryReady} className="mt-2 rounded-lg bg-[#17362d] px-3 py-2 text-[10px] font-bold text-white disabled:opacity-50">Simpan foto</button>
                  </form>
                  <form action={deleteGalleryItem}>
                    <input type="hidden" name="id" value={item.id} />
                    <button className="shrink-0 rounded-lg border border-[#ead9d4] px-3 py-2 text-[11px] font-bold text-[#a54f3d]">Hapus</button>
                  </form>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <section className="rounded-2xl border border-[#e2e6df] bg-white px-5 py-12 text-center text-sm text-[#68736d]">
          Belum ada foto di galeri.
        </section>
      )}
    </div>
  );
}

function TextField({ label, name }: { label: string; name: string }) {
  return (
    <div>
      <label className="mb-2 block text-xs font-bold" htmlFor={name}>{label}</label>
      <input id={name} name={name} required className="h-11 w-full rounded-xl border border-[#dfe4dd] px-3 text-sm" />
    </div>
  );
}
