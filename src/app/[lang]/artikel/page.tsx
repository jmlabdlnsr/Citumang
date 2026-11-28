import { notFound } from "next/navigation";
import { connection } from "next/server";
import HomePage from "@/components/home-page";
import { isLocale } from "@/lib/messages";
import { getPublicArticles, getPublicHomeAssets } from "@/lib/queries";

export default async function ArticlesPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  await connection();
  const [dbArticles, homeAssets] = await Promise.all([
    getPublicArticles(),
    getPublicHomeAssets(),
  ]);

  return (
    <HomePage
      locale={lang}
      pageType="articles"
      dbArticles={dbArticles}
      homeAssets={homeAssets}
    />
  );
}
