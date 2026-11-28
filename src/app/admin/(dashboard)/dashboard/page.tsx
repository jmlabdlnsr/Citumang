import { count } from "drizzle-orm";
import Link from "next/link";
import { connection } from "next/server";
import { db } from "@/db";
import { articles, faq, galleryItems, homeAssets, packages } from "@/db/schema";

export default async function DashboardPage() {
  await connection();
  const [
    [{ value: packageCount }],
    [{ value: galleryCount }],
    [{ value: articleCount }],
    [{ value: faqCount }],
    [{ value: assetCount }],
  ] = await Promise.all([
    db.select({ value: count() }).from(packages),
    db.select({ value: count() }).from(galleryItems),
    db.select({ value: count() }).from(articles),
    db.select({ value: count() }).from(faq),
    db.select({ value: count() }).from(homeAssets),
  ]);

  const cards = [
    { label: "Paket wisata", value: packageCount, href: "/admin/packages", tone: "bg-[#fff2e8] text-[#b65b2d]" },
    { label: "Galeri", value: galleryCount, href: "/admin/gallery", tone: "bg-[#e8f1ec] text-[#356957]" },
    { label: "Artikel", value: articleCount, href: "/admin/articles", tone: "bg-[#edf0f8] text-[#4d5f82]" },
    { label: "FAQ", value: faqCount, href: "/admin/faq", tone: "bg-[#f7eee0] text-[#86612f]" },
    { label: "Aset beranda", value: assetCount, href: "/admin/site-assets", tone: "bg-[#e8f1ec] text-[#356957]" },
  ];

  return (
    <div>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#d87842]">Dashboard</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-[-1.2px]">Ringkasan situs</h1>
        </div>
        <Link
          href="/id"
          target="_blank"
          className="rounded-xl border border-[#dde3dc] bg-white px-4 py-3 text-xs font-bold shadow-sm"
        >
          Lihat situs
        </Link>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="rounded-2xl border border-[#e2e6df] bg-white p-5 shadow-[0_8px_30px_rgba(29,43,38,.04)] transition hover:-translate-y-0.5"
          >
            <div className={`mb-5 grid size-10 place-items-center rounded-xl text-lg ${card.tone}`}>
              {card.value}
            </div>
            <p className="text-xs text-[#68736d]">{card.label}</p>
            <p className="mt-1 text-2xl font-extrabold">{card.value}</p>
          </Link>
        ))}
      </section>

    </div>
  );
}
