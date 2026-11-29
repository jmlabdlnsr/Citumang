import Image from "next/image";
import { connection } from "next/server";
import { db } from "@/db";
import { homeAssets } from "@/db/schema";
import { updateHomeAsset } from "@/app/admin/actions";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { HOME_ASSET_SLOTS, resolveMediaUrl } from "@/lib/home-assets";

export default async function SiteAssetsPage() {
  await connection();
  const rows = await db.select().from(homeAssets);
  const assetsByKey = new Map(rows.map((row) => [row.key, row]));
  const cloudinaryReady = isCloudinaryConfigured();

  return (
    <div>
      <header className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#d87842]">
          Media website
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-[-1.2px]">
          Aset Beranda
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#68736d]">
          Unggah tiga foto hero slideshow, serta foto profil dan destinasi.
          Foto baru disimpan di Cloudinary dan langsung digunakan di beranda.
        </p>
        {!cloudinaryReady && (
          <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
            Cloudinary belum dikonfigurasi. Isi CLOUDINARY_CLOUD_NAME,
            CLOUDINARY_API_KEY, dan CLOUDINARY_API_SECRET di .env.local, lalu
            mulai ulang server.
          </p>
        )}
      </header>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {HOME_ASSET_SLOTS.map((slot) => {
          const asset = assetsByKey.get(slot.key);

          return (
            <section
              key={slot.key}
              className="overflow-hidden rounded-2xl border border-[#e2e6df] bg-white"
            >
              <div className="border-b border-[#edf0ea] px-5 py-4">
                <h2 className="text-sm font-extrabold">{slot.label}</h2>
              </div>
              <div className="relative aspect-[16/10] bg-[#edf0ea]">
                {asset && resolveMediaUrl(asset.objectKey, asset.cloudinaryUrl) ? (
                  <Image
                    src={resolveMediaUrl(asset.objectKey, asset.cloudinaryUrl)!}
                    alt={slot.label}
                    fill
                    unoptimized
                    sizes="(max-width: 700px) 100vw, 400px"
                    className="object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 grid place-items-center px-6 text-center text-xs text-[#68736d]">
                    Belum diatur. Beranda masih memakai foto bawaan.
                  </div>
                )}
              </div>
              <form action={updateHomeAsset} className="space-y-3 p-5">
                <input type="hidden" name="key" value={slot.key} />
                <div>
                  <label
                    className="mb-2 block text-xs font-bold"
                    htmlFor={`file-${slot.key}`}
                  >
                    {asset ? "Pilih foto pengganti" : "Pilih foto"}
                  </label>
                  <input
                    id={`file-${slot.key}`}
                    name="file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                    required
                    disabled={!cloudinaryReady}
                    className="block w-full text-xs file:mr-3 file:h-10 file:border-0 file:bg-[#17362d] file:px-4 file:text-xs file:font-bold file:text-white disabled:opacity-50"
                  />
                  <p className="mt-2 text-[10px] text-[#68736d]">
                    JPEG, PNG, WebP, AVIF, atau GIF. Maksimal 5 MB.
                  </p>
                </div>
                <button
                  disabled={!cloudinaryReady}
                  className="h-10 w-full rounded-xl bg-[#d87842] text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {asset ? "Ganti foto" : "Unggah ke Cloudinary"}
                </button>
              </form>
            </section>
          );
        })}
      </div>
    </div>
  );
}
