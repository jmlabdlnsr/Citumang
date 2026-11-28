import { notFound } from "next/navigation";
import { connection } from "next/server";
import HomePage from "@/components/home-page";
import { isLocale } from "@/lib/messages";
import { getPublicHomeAssets, getPublicPackages } from "@/lib/queries";

export default async function PackagesPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  await connection();
  const [dbPackages, homeAssets] = await Promise.all([
    getPublicPackages(),
    getPublicHomeAssets(),
  ]);

  return (
    <HomePage
      locale={lang}
      pageType="packages"
      dbPackages={dbPackages}
      homeAssets={homeAssets}
    />
  );
}
