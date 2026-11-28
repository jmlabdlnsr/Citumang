import { notFound } from "next/navigation";
import { connection } from "next/server";
import HomePage from "@/components/home-page";
import { isLocale } from "@/lib/messages";
import { getPublicGallery, getPublicHomeAssets } from "@/lib/queries";

export default async function GalleryPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  await connection();
  const [dbGallery, homeAssets] = await Promise.all([
    getPublicGallery(),
    getPublicHomeAssets(),
  ]);

  return (
    <HomePage
      locale={lang}
      pageType="gallery"
      dbGallery={dbGallery}
      homeAssets={homeAssets}
    />
  );
}
