import "server-only";

/**
 * Lapisan tunggal untuk unggah dan hapus media (§7.4: akses storage tidak
 * boleh tersebar di banyak komponen).
 *
 * MinIO adalah jalur utama, Cloudinary jadi cadangan. Urutan ini disepakati
 * kelompok pada 29 November 2026 karena Soal 1 UAS meminta tiap server
 * memuat komponen "cloud storage" — MinIO berjalan di CT 102 milik sendiri,
 * sedangkan Cloudinary berada di infrastruktur pihak lain sehingga tidak
 * dapat diklaim sebagai bagian dari IaaS kelompok (§4.3).
 *
 * Cloudinary sengaja tidak dihapus: bila variabel MinIO belum diisi — misalnya
 * saat pengembangan lokal — unggahan tetap berfungsi lewat Cloudinary.
 */

import {
  buildPublicUrl,
  deleteObject,
  isStorageConfigured,
  makeObjectKey,
  uploadObject,
} from "@/lib/storage";
import {
  deleteCloudinaryImage,
  isCloudinaryConfigured,
  uploadCloudinaryImage,
} from "@/lib/cloudinary";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/avif",
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

/**
 * Bentuk hasil unggah, dipetakan langsung ke kolom tabel. Hanya salah satu
 * jalur yang terisi: objectKey (MinIO) atau pasangan cloudinary* (Cloudinary).
 */
export type StoredImage = {
  objectKey: string | null;
  cloudinaryPublicId: string | null;
  cloudinaryUrl: string | null;
};

function assertValidImage(file: File) {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Format gambar harus JPEG, PNG, WebP, AVIF, atau GIF.");
  }
  if (file.size === 0 || file.size > MAX_IMAGE_SIZE) {
    throw new Error("Ukuran gambar harus lebih dari 0 dan maksimal 5 MB.");
  }
}

/**
 * @param folder contoh "citumang/packages" — awalan "citumang/" dipakai
 * Cloudinary sebagai nama folder, sedangkan MinIO cukup memakai sisanya
 * karena bucket-nya sendiri sudah bernama `citumang`.
 */
export async function uploadMedia(
  file: File,
  folder: string,
): Promise<StoredImage> {
  assertValidImage(file);

  if (isStorageConfigured()) {
    const prefix = folder.replace(/^citumang\//, "");
    const key = makeObjectKey(prefix, file.name);
    const buffer = Buffer.from(await file.arrayBuffer());
    await uploadObject(key, buffer, file.type);
    return { objectKey: key, cloudinaryPublicId: null, cloudinaryUrl: null };
  }

  if (isCloudinaryConfigured()) {
    const image = await uploadCloudinaryImage(file, folder);
    return {
      objectKey: null,
      cloudinaryPublicId: image.publicId,
      cloudinaryUrl: image.url,
    };
  }

  throw new Error(
    "Penyimpanan belum dikonfigurasi. Isi variabel MINIO_* (disarankan) atau CLOUDINARY_*.",
  );
}

/** Menghapus objek dari penyimpanan mana pun yang menyimpannya. */
export async function deleteMedia(image: {
  objectKey?: string | null;
  cloudinaryPublicId?: string | null;
}): Promise<void> {
  if (image.objectKey && isStorageConfigured()) {
    await deleteObject(image.objectKey);
  }
  if (image.cloudinaryPublicId && isCloudinaryConfigured()) {
    await deleteCloudinaryImage(image.cloudinaryPublicId);
  }
}

/**
 * URL yang dipakai browser. Untuk MinIO sengaja memakai path relatif
 * `/media/<key>`, bukan alamat MinIO langsung: Nginx di CT 101 yang
 * meneruskannya, sehingga MinIO tetap tertutup dari internet (§5.6).
 *
 * `buildPublicUrl` hanya dipakai untuk keperluan internal (misalnya skrip di
 * jaringan yang sama), bukan untuk ditanam di halaman.
 */
export function mediaUrl(
  objectKey?: string | null,
  cloudinaryUrl?: string | null,
  localUrl?: string | null,
): string | null {
  if (objectKey) return `/media/${objectKey}`;
  if (cloudinaryUrl) return cloudinaryUrl;
  if (localUrl) return localUrl;
  return null;
}

export { buildPublicUrl };
