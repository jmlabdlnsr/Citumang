export const HOME_ASSET_SLOTS = [
  { key: "hero", label: "Hero — foto 1" },
  { key: "hero-2", label: "Hero — foto 2" },
  { key: "hero-3", label: "Hero — foto 3" },
  { key: "profile-main", label: "Profil — foto utama" },
  { key: "profile-detail", label: "Profil — foto detail" },
  { key: "destination-1", label: "Destinasi — foto 1" },
  { key: "destination-2", label: "Destinasi — foto 2" },
  { key: "destination-3", label: "Destinasi — foto 3" },
] as const;

export type HomeAssetKey = (typeof HOME_ASSET_SLOTS)[number]["key"];

export function isHomeAssetKey(value: string): value is HomeAssetKey {
  return HOME_ASSET_SLOTS.some((slot) => slot.key === value);
}

export function isCloudinaryImageUrl(
  url: string | null | undefined,
): boolean {
  return url?.startsWith("https://res.cloudinary.com/") ?? false;
}

/**
 * Gambar yang tidak perlu dioptimalkan ulang oleh next/image.
 *
 * Mencakup Cloudinary (sudah dioptimalkan di sisi mereka) dan objek MinIO
 * yang disajikan lewat `/media/*`. Untuk MinIO alasannya berbeda: optimasi
 * next/image menuntut CPU, sementara host hanya punya 2 core yang dipakai
 * bersama tiga container (§3.1 Dokumen Rancangan).
 */
export function isUnoptimizedImageUrl(
  url: string | null | undefined,
): boolean {
  if (!url) return false;
  return isCloudinaryImageUrl(url) || url.startsWith("/media/");
}

/**
 * URL gambar yang dipakai browser, berurutan: MinIO, Cloudinary, lalu sisa
 * file lokal lama.
 *
 * Objek MinIO disajikan lewat path relatif `/media/<key>` yang diteruskan
 * Nginx di CT 101 ke CT 102, bukan alamat MinIO langsung — MinIO tidak boleh
 * terjangkau dari internet (§5.6 Dokumen Rancangan).
 */
export function resolveMediaUrl(
  objectKey?: string | null,
  cloudinaryUrl?: string | null,
  localUrl?: string | null,
): string | null {
  if (objectKey) return `/media/${objectKey}`;
  if (cloudinaryUrl) return cloudinaryUrl;
  if (localUrl) return localUrl;
  return null;
}
