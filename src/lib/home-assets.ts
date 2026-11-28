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
