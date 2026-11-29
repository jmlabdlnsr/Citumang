"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { messages, type Locale } from "@/lib/messages";
import { site } from "@/lib/site";
import { isUnoptimizedImageUrl } from "@/lib/home-assets";
import { Brand, Icon } from "./icon";
import ReservationForm from "./reservation-form";
import type {
  PublicPackage,
  PublicGalleryItem,
  PublicArticle,
  PublicFaq,
  PublicHomeAssets,
} from "@/lib/queries";

// ─── Unified display types (DB ↔ static fallback) ────────────────────────────
type DisplayPkg = {
  key: string;
  name: string;
  category: string;
  description: string;
  coverSrc: string | null;
  coverAlt: string;
  detailText: string;
  features: string[];
};
type DisplayGalleryPic = {
  key: string;
  src: string | null;
  alt: string;
  label: string;
  location: string;
};
type DisplayArt = {
  key: string;
  title: string;
  category: string;
  text: string;
  coverSrc: string | null;
};
type DisplayFaqItem = { key: string; question: string; answer: string };
export type HomePageType = "home" | "packages" | "gallery" | "articles";

type Overlay =
  | { kind: "gallery"; index: number }
  | { kind: "experience"; index: number }
  | { kind: "article"; index: number }
  | null;

function Modal({
  children,
  title,
  onClose,
  closeLabel,
  wide = false,
}: {
  children: ReactNode;
  title: string;
  onClose: () => void;
  closeLabel: string;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    dialog?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`[margin:auto] [padding:0] [border:0] [border-radius:20px] [width:min(580px,_calc(100vw_-_32px))] [max-height:calc(100dvh_-_40px)] [color:var(--foreground)] [background:white] [box-shadow:0_30px_90px_#10251f40] [&::backdrop]:[background:#10251f99] [&::backdrop]:[backdrop-filter:blur(5px)] ${wide ? "[width:min(940px,_calc(100vw_-_32px))]" : ""}`}
      aria-labelledby="modal-title"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="[display:flex] [align-items:center] [justify-content:space-between] [gap:20px] [padding:22px_28px] [border-bottom:1px_solid_var(--line)] [position:sticky] [top:0] [background:white] [z-index:2] max-[700px]:[padding:17px_20px]">
        <h2 className="[font-size:21px] [letter-spacing:-0.6px] max-[700px]:[font-size:18px]" id="modal-title">{title}</h2>
        <button
          className="[width:38px] [height:38px] [border-radius:50%] [display:inline-flex] [align-items:center] [justify-content:center] [flex-shrink:0] [transition:background_0.2s,_transform_0.2s] [background:var(--soft)] [color:var(--foreground)] [&:hover]:[background:var(--line)] forced-colors:[border:1px_solid_ButtonText]"
          onClick={onClose}
          aria-label={closeLabel}
        >
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  );
}

const sectionWidth = "mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10";
const eyebrowStyle = "mb-3 text-xs font-bold uppercase tracking-[0.22em] text-[var(--primary)]";
const primaryAction = "inline-flex items-center justify-center gap-2 rounded-full bg-[var(--primary)] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-black/15 transition hover:-translate-y-0.5 hover:bg-[var(--primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f5b27d]";
const heroAction = "inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-8 py-4 text-sm font-semibold text-white shadow-lg shadow-black/15 transition hover:-translate-y-0.5 hover:bg-[var(--primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f5b27d]";
const floatingWhatsAppStyle = "fixed bottom-5 right-5 z-40 grid size-14 place-items-center rounded-full bg-[#25D366] text-white shadow-xl shadow-black/25 transition hover:-translate-y-0.5 hover:bg-[#20b858] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#128c4a]";

function makeWhatsAppUrl(message: string): string {
  const baseUrl = site.whatsappNumber
    ? `https://wa.me/${site.whatsappNumber}`
    : "https://wa.me";
  return `${baseUrl}?text=${encodeURIComponent(message)}`;
}

export default function HomePage({
  locale,
  dbPackages,
  dbGallery,
  dbArticles,
  dbFaq,
  homeAssets,
  pageType = "home",
}: {
  locale: Locale;
  dbPackages?: PublicPackage[];
  dbGallery?: PublicGalleryItem[];
  dbArticles?: PublicArticle[];
  dbFaq?: PublicFaq[];
  homeAssets?: PublicHomeAssets;
  pageType?: HomePageType;
}) {
  const router = useRouter();
  const t = messages[locale];
  const packages = dbPackages ?? [];
  const gallery = dbGallery ?? [];
  const articleRows = dbArticles ?? [];
  const faqRows = dbFaq ?? [];
  const assets = homeAssets ?? {};
  const fallbackPhotos = t.photos;
  const destinationImageKeys = [
    "destination-1",
    "destination-2",
    "destination-3",
  ] as const;
  const photos = fallbackPhotos.map((photo, index) => ({
    ...photo,
    src: assets[destinationImageKeys[index]] ?? photo.src,
  }));
  const heroSlides = [
    assets.hero ?? photos[0].src,
    assets["hero-2"] ?? photos[1].src,
    assets["hero-3"] ?? photos[2].src,
  ];
  const heroTrackSlides = [...heroSlides, heroSlides[0]];
  const profileMainImage = assets["profile-main"] ?? photos[0].src;
  const profileDetailImage = assets["profile-detail"] ?? photos[2].src;
  const experiences = t.packages.experiences;
  const articles = t.articles.items;
  const navigation = [
    { ...t.navigation[0], href: `/${locale}` },
    { ...t.navigation[1], href: `/${locale}/paket-wisata` },
    { ...t.navigation[2], href: `/${locale}/galeri` },
    { ...t.navigation[3], href: `/${locale}/artikel` },
  ];
  const activeNavigationIndex = {
    home: 0,
    packages: 1,
    gallery: 2,
    articles: 3,
  }[pageType];
  const routeSuffix = {
    home: "",
    packages: "/paket-wisata",
    gallery: "/galeri",
    articles: "/artikel",
  }[pageType];

  // ─── Unified display arrays (DB data → display, with static fallback) ───────
  const displayPkgs: DisplayPkg[] =
    packages.length > 0
      ? packages.map((p) => ({
          key: p.slug,
          name: locale === "id" ? p.nameId : p.nameEn,
          category: locale === "id" ? "Paket Wisata" : "Tour Package",
          description:
            (locale === "id" ? p.descriptionId : p.descriptionEn) ?? "",
          coverSrc: p.coverUrl,
          coverAlt: locale === "id" ? p.nameId : p.nameEn,
          detailText:
            (locale === "id" ? p.descriptionId : p.descriptionEn) ?? "",
          features: p.fasilitas,
        }))
      : experiences.map((item) => ({
          key: item.title,
          name: item.title,
          category: item.category,
          description: item.description,
          coverSrc: photos[item.photo].src,
          coverAlt: photos[item.photo].alt,
          detailText: item.details,
          features: [...item.notes],
        }));

  const displayGallery: DisplayGalleryPic[] =
    gallery.length > 0
      ? gallery.map((item) => ({
          key: String(item.id),
          src: item.imageUrl,
          alt: locale === "id" ? item.altId : item.altEn,
          label: locale === "id" ? item.titleId : item.titleEn,
          location: locale === "id" ? item.titleId : item.titleEn,
        }))
      : photos.map((photo) => ({
          key: photo.src,
          src: photo.src,
          alt: photo.alt,
          label: photo.label,
          location: photo.location,
        }));

  const displayArticles: DisplayArt[] =
    articleRows.length > 0
      ? articleRows.map((a) => ({
          key: a.slug,
          title: locale === "id" ? a.titleId : a.titleEn,
          category:
            (locale === "id" ? a.kategoriNamaId : a.kategoriNamaEn) ??
            (locale === "id" ? "Artikel" : "Article"),
          text:
            (locale === "id" ? a.excerptId : a.excerptEn) ?? "",
          coverSrc: a.coverUrl,
        }))
      : articles.map((a) => ({
          key: a.title,
          title: a.title,
          category: a.category,
          text: a.text,
          coverSrc: photos[a.photo]?.src ?? null,
        }));

  const displayFaq: DisplayFaqItem[] =
    faqRows.length > 0
      ? faqRows.map((item) => ({
          key: String(item.id),
          question:
            locale === "id" ? item.pertanyaanId : item.pertanyaanEn,
          answer: locale === "id" ? item.jawabanId : item.jawabanEn,
        }))
      : t.information.faq.map((item) => ({
          key: item.question,
          question: item.question,
          answer: item.answer,
        }));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [navScrolled, setNavScrolled] = useState(pageType !== "home");
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroTransitionEnabled, setHeroTransitionEnabled] = useState(true);
  const [heroHovered, setHeroHovered] = useState(false);
  const [heroFocused, setHeroFocused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const menuRef = useRef<HTMLButtonElement>(null);
  const close = () => setOverlay(null);
  const whatsappHref = makeWhatsAppUrl(t.whatsapp.message);
  const packageWhatsAppUrl = (name: string) =>
    makeWhatsAppUrl(
      locale === "id"
        ? `Halo, saya ingin bertanya tentang paket wisata ${name}.`
        : `Hello, I would like to ask about the ${name} tour package.`,
    );

  useEffect(() => {
    const updateNavbar = () =>
      setNavScrolled(pageType !== "home" || window.scrollY > 24);
    updateNavbar();
    window.addEventListener("scroll", updateNavbar, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateNavbar);
    };
  }, [pageType]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);
    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);
    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (
      pageType !== "home" ||
      heroHovered ||
      heroFocused ||
      prefersReducedMotion
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      setHeroIndex((current) => (current + 1) % heroTrackSlides.length);
    }, 5000);
    return () => window.clearInterval(interval);
  }, [
    pageType,
    heroHovered,
    heroFocused,
    prefersReducedMotion,
    heroTrackSlides.length,
  ]);

  useEffect(() => {
    if (heroTransitionEnabled) return;
    const frame = window.requestAnimationFrame(() =>
      setHeroTransitionEnabled(true),
    );
    return () => window.cancelAnimationFrame(frame);
  }, [heroTransitionEnabled]);

  const visiblePackages =
    pageType === "home" ? displayPkgs.slice(0, 3) : displayPkgs;
  const visibleGallery =
    pageType === "home" ? displayGallery.slice(0, 3) : displayGallery;
  const visibleArticles =
    pageType === "home" ? displayArticles.slice(0, 3) : displayArticles;

  return (
    <>
      <a
        className="fixed left-4 top-[-5rem] z-[60] rounded-lg bg-white px-4 py-3 text-[var(--foreground)] shadow-lg focus:top-4"
        href="#konten"
      >
        {t.accessibility.skipToContent}
      </a>
      <main id="konten">
        <header
          className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
            navScrolled
              ? "border-b border-white/10 bg-[#10251f] shadow-lg shadow-black/10"
              : "bg-transparent"
          }`}
        >
          <div className={`${sectionWidth} relative flex min-h-[82px] items-center justify-between gap-5`}>
            <Brand inverted homeLabel={t.accessibility.homeLink} homeHref={`/${locale}`} />
            <nav className="hidden items-center gap-7 lg:flex" aria-label={t.accessibility.mainNavigation}>
              {navigation.map((item, index) => (
                <a
                  key={item.href}
                  href={item.href}
                  className={`relative py-3 text-sm font-medium transition-colors after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-[#e58b50] after:transition-transform ${activeNavigationIndex === index ? "text-white after:scale-x-100" : "text-white/75 after:scale-x-0 hover:text-white"}`}
                  aria-current={activeNavigationIndex === index ? "page" : undefined}
                >
                  {item.label}
                </a>
              ))}
            </nav>
            <div className="flex items-center gap-3">
              <nav className="flex items-center gap-1 text-xs font-semibold text-white" aria-label={t.language.label}>
                {(["id", "en"] as const).map((target, index) => (
                  <span key={target} className="flex items-center gap-1">
                    {index > 0 && <span aria-hidden="true" className="text-white/50">|</span>}
                    <a
                      className={`rounded px-1.5 py-2 transition hover:text-[#f5bd8d] ${locale === target ? "text-[#f5bd8d]" : "text-white/75"}`}
                      href={`/${target}${routeSuffix}`}
                      lang={target}
                      aria-current={locale === target ? "page" : undefined}
                      onClick={(event) => {
                        event.preventDefault();
                        router.push(`/${target}${routeSuffix}`);
                      }}
                    >
                      {target.toUpperCase()}
                    </a>
                  </span>
                ))}
              </nav>
              <a
                className="hidden items-center gap-2 rounded-md border border-white/50 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:inline-flex"
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t.header.inquiry} <Icon name="arrow" width="16" height="16" />
              </a>
              <button
                ref={menuRef}
                className="grid size-10 place-items-center rounded-full border border-white/25 text-white transition hover:bg-white/10 lg:hidden"
                aria-label={mobileOpen ? t.accessibility.closeMenu : t.accessibility.openMenu}
                aria-expanded={mobileOpen}
                aria-controls="mobile-navigation"
                onClick={() => setMobileOpen((open) => !open)}
              >
                <Icon name={mobileOpen ? "close" : "menu"} />
              </button>
            </div>
            {mobileOpen && (
              <nav
                id="mobile-navigation"
                className="absolute inset-x-0 top-[calc(100%+0.5rem)] rounded-2xl border border-white/15 bg-[#10251f]/95 p-3 shadow-2xl backdrop-blur-xl lg:hidden"
                aria-label={t.accessibility.mobileNavigation}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    setMobileOpen(false);
                    menuRef.current?.focus();
                  }
                }}
              >
                {navigation.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className="flex items-center justify-between rounded-xl px-4 py-3 text-sm text-white/85 transition hover:bg-white/10 hover:text-white"
                    onClick={() => {
                      setMobileOpen(false);
                    }}
                  >
                    {item.label} <Icon name="arrow" width="16" height="16" />
                  </a>
                ))}
              </nav>
            )}
          </div>
        </header>
        {pageType === "home" && (
          <>
        <section
          id="beranda"
          className="relative isolate flex min-h-[760px] flex-col justify-center overflow-hidden bg-[#10251f] text-white lg:min-h-[820px]"
          aria-label={t.hero.regionLabel}
          onMouseEnter={() => setHeroHovered(true)}
          onMouseLeave={() => setHeroHovered(false)}
          onFocusCapture={() => setHeroFocused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setHeroFocused(false);
            }
          }}
        >
          <div
            aria-hidden="true"
            className={`absolute inset-y-0 left-0 -z-10 flex ease-in-out motion-reduce:transition-none ${
              heroTransitionEnabled ? "transition-transform duration-700" : ""
            }`}
            style={{
              width: `${heroTrackSlides.length * 100}%`,
              transform: `translateX(-${(heroIndex * 100) / heroTrackSlides.length}%)`,
            }}
            onTransitionEnd={() => {
              if (heroIndex === heroSlides.length) {
                setHeroTransitionEnabled(false);
                setHeroIndex(0);
              }
            }}
          >
            {heroTrackSlides.map((slide, index) => (
              <div
                key={index}
                className="relative h-full"
                style={{ flex: `0 0 ${100 / heroTrackSlides.length}%` }}
              >
                <Image
                  className="object-cover"
                  src={slide}
                  alt=""
                  fill
                  unoptimized={isUnoptimizedImageUrl(slide)}
                  loading={index === 0 ? "eager" : "lazy"}
                  sizes="100vw"
                />
              </div>
            ))}
          </div>
          <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#10251f]/55 via-[#10251f]/25 to-[#10251f]/50" />
          <div className={`${sectionWidth} relative z-10 py-36 text-center sm:py-40`}>
            <h1 className="mx-auto max-w-5xl text-4xl font-semibold leading-[1.08] tracking-[-0.04em] text-white drop-shadow-lg sm:text-5xl lg:text-6xl">
              {t.hero.title}
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-white/80 sm:text-lg sm:leading-8">
              {t.hero.description}
            </p>
            <div className="mt-9 flex justify-center">
              <a className={heroAction} href={navigation[1].href}>
                {t.hero.action} <Icon name="arrow" width="18" height="18" />
              </a>
            </div>
          </div>
          <div className="absolute inset-x-0 bottom-7 z-10 flex items-center justify-center gap-4">
            <div className="flex items-center gap-2">
              {heroSlides.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  aria-label={t.hero.showSlide(index + 1, heroSlides.length)}
                  aria-pressed={heroIndex === index}
                  onClick={() => setHeroIndex(index)}
                  className={`h-2.5 rounded-full transition-all focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${
                    heroIndex === index
                      ? "w-8 bg-white"
                      : "w-2.5 bg-white/55 hover:bg-white/85"
                  }`}
                />
              ))}
            </div>
          </div>
        </section>

        <section id="profil" className="bg-[#f7f7f3] py-20 sm:py-28">
          <div className={`${sectionWidth} grid items-center gap-12 lg:grid-cols-2 lg:gap-20`}>
            <div className="relative mx-auto w-full max-w-xl pb-12 pr-8 sm:pb-14 sm:pr-12">
              <div className="relative h-[330px] overflow-hidden rounded-[2rem] sm:h-[440px]">
                <Image src={profileMainImage} alt={photos[0].alt} fill unoptimized={isUnoptimizedImageUrl(profileMainImage)} sizes="(max-width: 700px) 90vw, 560px" className="object-cover" />
              </div>
              <div className="absolute bottom-0 right-0 h-40 w-40 overflow-hidden rounded-3xl border-[6px] border-[#f7f7f3] shadow-xl sm:h-56 sm:w-56">
                <Image src={profileDetailImage} alt={photos[2].alt} fill unoptimized={isUnoptimizedImageUrl(profileDetailImage)} sizes="220px" className="object-cover" />
              </div>
              <div className="absolute left-4 top-6 rounded-full bg-white/95 px-4 py-2 text-xs font-semibold text-[#294037] shadow-lg sm:left-8 sm:top-8">
                {t.profile.imageCaption}
              </div>
            </div>
            <div>
              <p className={eyebrowStyle}>{t.profile.eyebrow}</p>
              <h2 className="max-w-xl text-3xl font-semibold leading-tight tracking-[-0.035em] text-[var(--foreground)] sm:text-5xl">
                {t.profile.title}
              </h2>
              <p className="mt-6 max-w-xl text-base leading-7 text-[var(--muted)]">
                {t.profile.description}
              </p>
              <div className="mt-8 grid gap-5 sm:grid-cols-2">
                {t.profile.highlights.map((highlight) => (
                  <div className="border-l-2 border-[#d87842] pl-4" key={highlight.title}>
                    <h3 className="font-semibold text-[var(--foreground)]">{highlight.title}</h3>
                    <p className="mt-1 text-sm leading-6 text-[var(--muted)]">{highlight.description}</p>
                  </div>
                ))}
              </div>
              <a className={`${primaryAction} mt-8`} href="#informasi">
                {t.profile.action} <Icon name="arrow" width="17" height="17" />
              </a>
            </div>
          </div>
        </section>

        <section className="bg-white py-20 sm:py-28" aria-labelledby="destinasi-title">
          <div className={sectionWidth}>
            <div className="mb-9 flex flex-col gap-4 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className={eyebrowStyle}>{t.destinations.eyebrow}</p>
                <h2 id="destinasi-title" className="text-3xl font-semibold tracking-[-0.03em] text-[var(--foreground)] sm:text-4xl">
                  {t.destinations.title}
                </h2>
              </div>
              <p className="max-w-md text-sm leading-6 text-[var(--muted)]">
                {t.destinations.description}
              </p>
            </div>
            <div className="grid gap-4 lg:grid-cols-3 lg:grid-rows-2">
              {photos.map((photo, index) => (
                <button
                  key={photo.src}
                  className={`group relative min-h-[260px] overflow-hidden rounded-[1.5rem] text-left sm:min-h-[320px] ${index === 0 ? "lg:col-span-2 lg:row-span-2 lg:min-h-[540px]" : "lg:min-h-[263px]"}`}
                  onClick={() => setOverlay({ kind: "gallery", index })}
                  aria-label={`${t.destinations.openPhoto} ${photo.location}`}
                >
                  <Image src={photo.src} alt={photo.alt} fill unoptimized={isUnoptimizedImageUrl(photo.src)} sizes={index === 0 ? "(max-width: 1024px) 100vw, 760px" : "(max-width: 1024px) 100vw, 380px"} className="object-cover transition duration-700 group-hover:scale-105" />
                  <span className="absolute inset-0 bg-gradient-to-t from-[#101d18]/85 via-[#101d18]/10 to-transparent" />
                  <span className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8">
                    <span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.22em] text-[#f5bd8d]">0{index + 1} / {t.destinations.category}</span>
                    <span className="block text-2xl font-semibold sm:text-3xl">{photo.location}</span>
                    <span className="mt-2 inline-flex items-center gap-2 text-sm text-white/80">{t.destinations.openPhoto} <Icon name="arrow" width="15" height="15" /></span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
          </>
        )}

        {(pageType === "home" || pageType === "packages") && (
        <section id="paket-wisata" className={`${pageType === "home" ? "py-20 sm:py-28" : "pb-20 pt-32 sm:pb-28 sm:pt-36"} bg-[#eef0e9]`} aria-labelledby="paket-title">
          <div className={sectionWidth}>
            <div className="mb-9 flex flex-col gap-5 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className={eyebrowStyle}>{t.packages.eyebrow}</p>
                <h2 id="paket-title" className="text-3xl font-semibold tracking-[-0.03em] text-[var(--foreground)] sm:text-4xl">
                  {t.packages.title}
                </h2>
              </div>
              <p className="max-w-md text-sm leading-6 text-[var(--muted)]">
                {t.packages.description}
              </p>
            </div>
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {visiblePackages.map((item, index) => (
                <article key={item.key} className="overflow-hidden rounded-[1.5rem] bg-white shadow-sm ring-1 ring-black/5 transition hover:-translate-y-1 hover:shadow-xl">
                  <button
                    className="group relative block h-56 w-full overflow-hidden text-left"
                    onClick={() => setOverlay({ kind: "experience", index })}
                    aria-label={`${t.packages.openDetails} ${item.name}`}
                  >
                    {item.coverSrc ? (
                      <Image src={item.coverSrc} alt={item.coverAlt} fill unoptimized={isUnoptimizedImageUrl(item.coverSrc)} sizes="(max-width: 700px) 100vw, 400px" className="object-cover transition duration-700 group-hover:scale-105" />
                    ) : (
                      <Image src={photos[0].src} alt={photos[0].alt} fill unoptimized={isUnoptimizedImageUrl(photos[0].src)} sizes="(max-width: 700px) 100vw, 400px" className="object-cover transition duration-700 group-hover:scale-105" />
                    )}
                    <span className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
                    <span className="absolute bottom-4 left-5 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#35433c]">{item.category}</span>
                  </button>
                  <div className="p-6">
                    <h3 className="text-xl font-semibold text-[var(--foreground)]">{item.name}</h3>
                    <p className="mt-3 min-h-12 text-sm leading-6 text-[var(--muted)]">{item.description}</p>
                    <div className="mt-6 flex items-center justify-between gap-3 border-t border-[var(--line)] pt-5">
                      <button className="text-sm font-semibold text-[var(--foreground)] transition hover:text-[var(--primary)]" onClick={() => setOverlay({ kind: "experience", index })}>
                        {t.packages.openDetails}
                      </button>
                      <a className={`${primaryAction} px-4 py-2.5 text-xs`} href={packageWhatsAppUrl(item.name)} target="_blank" rel="noopener noreferrer">
                        {t.packages.inquire} <Icon name="arrow" width="14" height="14" />
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            {pageType === "home" && (
              <div className="mt-8 text-center">
                <a className={primaryAction} href={navigation[1].href}>
                  {locale === "id" ? "Lihat semua paket" : "View all packages"}
                  <Icon name="arrow" width="17" height="17" />
                </a>
              </div>
            )}
          </div>
        </section>
        )}

        {(pageType === "home" || pageType === "gallery") && (
        <section id="galeri" className={`${pageType === "home" ? "py-20 sm:py-28" : "pb-20 pt-32 sm:pb-28 sm:pt-36"} bg-[#f7f7f3]`} aria-labelledby="galeri-title">
          <div className={sectionWidth}>
            <div className="mb-9 flex items-end justify-between gap-5 sm:mb-12">
              <div>
                <p className={eyebrowStyle}>{t.gallery.eyebrow}</p>
                <h2 id="galeri-title" className="text-3xl font-semibold tracking-[-0.03em] text-[var(--foreground)] sm:text-4xl">{t.gallery.title}</h2>
              </div>
              <span className="hidden text-sm text-[var(--muted)] sm:inline">{t.gallery.hint}</span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
              {visibleGallery.map((photo, index) => (
                <button
                  key={photo.key}
                  className={`group relative overflow-hidden rounded-2xl text-left ${index === 0 ? "col-span-2 aspect-[1.7] lg:col-span-1 lg:aspect-[0.95]" : "aspect-[0.95]"}`}
                  onClick={() => setOverlay({ kind: "gallery", index })}
                  aria-label={`${t.gallery.openPhoto} ${photo.location}`}
                >
                  {photo.src && <Image src={photo.src} alt={photo.alt} fill unoptimized={isUnoptimizedImageUrl(photo.src)} sizes="(max-width: 700px) 50vw, 400px" className="object-cover transition duration-700 group-hover:scale-105" />}
                  <span className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                  <span className="absolute bottom-4 left-4 text-sm font-semibold text-white sm:bottom-6 sm:left-6 sm:text-base">{photo.label}</span>
                </button>
              ))}
            </div>
            {pageType === "home" && (
              <div className="mt-8 text-center">
                <a className={primaryAction} href={navigation[2].href}>
                  {locale === "id" ? "Lihat seluruh galeri" : "View full gallery"}
                  <Icon name="arrow" width="17" height="17" />
                </a>
              </div>
            )}
          </div>
        </section>
        )}

        {(pageType === "home" || pageType === "articles") && (
        <section id="artikel" className={`${pageType === "home" ? "py-20 sm:py-28" : "pb-20 pt-32 sm:pb-28 sm:pt-36"} bg-white`} aria-labelledby="artikel-title">
          <div className={sectionWidth}>
            <div className="mb-9 flex flex-col gap-4 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className={eyebrowStyle}>{t.articles.eyebrow}</p>
                <h2 id="artikel-title" className="text-3xl font-semibold tracking-[-0.03em] text-[var(--foreground)] sm:text-4xl">{t.articles.title}</h2>
              </div>
              <p className="max-w-sm text-sm leading-6 text-[var(--muted)]">{t.articles.description}</p>
            </div>
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {visibleArticles.map((article, index) => (
                <article key={article.key} className="flex min-h-[280px] flex-col rounded-[1.5rem] border border-[var(--line)] bg-[#fbfbf8] p-6 sm:p-7">
                  <div className="mb-7 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--primary)]">{article.category}</span>
                    <span className="text-2xl font-light text-[#c8cec5]">0{index + 1}</span>
                  </div>
                  <h3 className="text-xl font-semibold leading-snug text-[var(--foreground)]">{article.title}</h3>
                  <p className="mt-3 flex-1 text-sm leading-6 text-[var(--muted)]">{article.text.slice(0, 130)}...</p>
                  <button className="mt-6 inline-flex items-center gap-2 self-start text-sm font-semibold text-[var(--foreground)] transition hover:text-[var(--primary)]" onClick={() => setOverlay({ kind: "article", index })}>
                    {t.articles.read} <Icon name="arrow" width="15" height="15" />
                  </button>
                </article>
              ))}
            </div>
            {pageType === "home" && (
              <div className="mt-8 text-center">
                <a className={primaryAction} href={navigation[3].href}>
                  {locale === "id" ? "Lihat semua artikel" : "View all articles"}
                  <Icon name="arrow" width="17" height="17" />
                </a>
              </div>
            )}
          </div>
        </section>
        )}

        {pageType === "home" && (
        <section id="informasi" className="bg-[#f7f7f3] py-20 sm:py-28" aria-labelledby="informasi-title">
          <div className={`${sectionWidth} grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20`}>
            <div>
              <p className={eyebrowStyle}>{t.information.eyebrow}</p>
              <h2 id="informasi-title" className="max-w-lg text-3xl font-semibold leading-tight tracking-[-0.03em] text-[var(--foreground)] sm:text-4xl">
                {t.information.title}
              </h2>
              <p className="mt-5 max-w-lg text-sm leading-7 text-[var(--muted)]">
                {t.information.description}
              </p>
              <a className={`${primaryAction} mt-7`} href={site.mapsUrl} target="_blank" rel="noopener noreferrer">
                <Icon name="pin" width="17" height="17" /> {t.information.map}
              </a>
              <div className="mt-8 rounded-2xl border border-[var(--line)] bg-white p-5">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">{t.information.contact}</p>
                <p className="mt-2 font-semibold text-[var(--foreground)]">{site.location[locale]}</p>
                <a className="mt-1 block text-sm text-[var(--muted)] hover:text-[var(--primary)]" href={whatsappHref} target="_blank" rel="noopener noreferrer">{site.phoneDisplay}</a>
              </div>
            </div>
            <div className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
              {displayFaq.map(({ key, question, answer }) => (
                <details key={key} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-5 text-base font-semibold text-[var(--foreground)] marker:hidden">
                    {question}
                    <Icon name="chevron" className="shrink-0 text-[var(--primary)] transition-transform group-open:rotate-180" width="18" height="18" />
                  </summary>
                  <p className="max-w-2xl pt-4 text-sm leading-7 text-[var(--muted)]">{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        )}

        {pageType === "home" ? (
          <section
            id="reservasi"
            className="bg-[#eef0e9] py-20 sm:py-28"
            aria-labelledby="reservasi-title"
          >
            <div className={sectionWidth}>
              <h2
                id="reservasi-title"
                className="mb-8 text-3xl font-semibold leading-tight text-[#142720] sm:text-4xl"
              >
                {t.reservation.title}
              </h2>
              <div className="max-w-3xl">
                <ReservationForm locale={locale} packages={packages} />
              </div>
            </div>
          </section>
        ) : null}

        <section className="bg-[#142720] py-16 text-white sm:py-20">
          <div className={`${sectionWidth} flex flex-col items-start justify-between gap-8 sm:flex-row sm:items-center`}>
            <div>
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-[#e9a16e]">{t.cta.eyebrow}</p>
              <h2 className="max-w-2xl text-3xl font-semibold leading-tight sm:text-4xl">{t.cta.title}</h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-white/70">{t.cta.description}</p>
            </div>
            <a className={`${primaryAction} shrink-0`} href={whatsappHref} target="_blank" rel="noopener noreferrer">
              {t.cta.action} <Icon name="arrow" width="17" height="17" />
            </a>
          </div>
        </section>
      </main>

      <footer className="bg-[#0d1b16] py-12 text-white">
        <div className={`${sectionWidth} grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_0.8fr]`}>
          <div>
            <Brand inverted homeLabel={t.accessibility.homeLink} homeHref={`/${locale}`} />
            <p className="mt-4 max-w-sm text-sm leading-6 text-white/65">{t.footer.description}</p>
          </div>
          <div className="flex flex-col items-start gap-3 text-sm text-white/70">
            <h3 className="mb-1 font-semibold text-white">{t.footer.explore}</h3>
            {navigation.map((item) => <a className="transition hover:text-[#f1a370]" key={item.href} href={item.href}>{item.label}</a>)}
          </div>
          <div className="flex flex-col items-start gap-3 text-sm text-white/70">
            <h3 className="mb-1 font-semibold text-white">{t.footer.contact}</h3>
            <span>{site.location[locale]}</span>
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="transition hover:text-[#f1a370]">{site.phoneDisplay}</a>
          </div>
        </div>
        <div className={`${sectionWidth} mt-10 border-t border-white/15 pt-5 text-xs text-white/50`}>
          {t.footer.copyright}
        </div>
      </footer>

      <a
        className={floatingWhatsAppStyle}
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t.whatsapp.ariaLabel}
        title={t.whatsapp.title}
      >
        <Icon name="chat" width="22" height="22" />
      </a>

      {overlay && (
        <Modal
          key={overlay.kind}
          title={
            overlay.kind === "gallery"
              ? (displayGallery[overlay.index]?.label ?? "")
              : overlay.kind === "experience"
                ? (displayPkgs[overlay.index]?.name ?? "")
                : (displayArticles[overlay.index]?.title ?? "")
          }
          onClose={close}
          closeLabel={t.accessibility.closeDialog}
          wide={overlay.kind === "gallery"}
        >
          {overlay.kind === "gallery" && (
            <div className="p-5">
              <div className="relative h-[min(60vw,520px)] overflow-hidden rounded-xl bg-[#10251f]">
                {displayGallery[overlay.index]?.src && (
                  <Image src={displayGallery[overlay.index].src!} alt={displayGallery[overlay.index].alt} fill unoptimized={isUnoptimizedImageUrl(displayGallery[overlay.index].src)} sizes="(max-width: 700px) 95vw, 900px" className="object-contain" />
                )}
              </div>
              <div className="mt-4 flex items-center justify-between gap-4">
                <div aria-live="polite">
                  <p className="font-semibold text-[var(--foreground)]">{displayGallery[overlay.index]?.location}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">{overlay.index + 1} / {displayGallery.length} | {t.gallery.dialogPreview}</p>
                </div>
                <div className="flex gap-2">
                  <button className="grid size-10 place-items-center rounded-full bg-[var(--soft)] text-[var(--foreground)]" aria-label={t.gallery.previousPhoto} onClick={() => setOverlay({ kind: "gallery", index: (overlay.index + displayGallery.length - 1) % displayGallery.length })}>
                    <Icon name="arrow" className="rotate-180" />
                  </button>
                  <button className="grid size-10 place-items-center rounded-full bg-[var(--primary)] text-white" aria-label={t.gallery.nextPhoto} onClick={() => setOverlay({ kind: "gallery", index: (overlay.index + 1) % displayGallery.length })}>
                    <Icon name="arrow" />
                  </button>
                </div>
              </div>
              <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
                {displayGallery.map((photo, index) => (
                  <button key={photo.key} className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-lg ${overlay.index === index ? "ring-2 ring-[var(--primary)] ring-offset-2" : "opacity-65 hover:opacity-100"}`} aria-label={`${t.gallery.showPhoto} ${photo.location}`} aria-pressed={overlay.index === index} onClick={() => setOverlay({ kind: "gallery", index })}>
                    {photo.src && <Image src={photo.src} alt="" fill unoptimized={isUnoptimizedImageUrl(photo.src)} sizes="100px" className="object-cover" />}
                  </button>
                ))}
              </div>
            </div>
          )}
          {overlay.kind === "experience" && (
            <div className="p-6 sm:p-8">
              <div className="relative mb-6 h-56 overflow-hidden rounded-2xl">
                <Image
                  src={displayPkgs[overlay.index]?.coverSrc ?? photos[0].src}
                  alt={displayPkgs[overlay.index]?.coverAlt ?? photos[0].alt}
                  fill
                  unoptimized={isUnoptimizedImageUrl(displayPkgs[overlay.index]?.coverSrc ?? photos[0].src)}
                  sizes="600px" className="object-cover"
                />
              </div>
              <p className="text-sm leading-7 text-[var(--muted)]">{displayPkgs[overlay.index]?.detailText}</p>
              {(displayPkgs[overlay.index]?.features.length ?? 0) > 0 && (
                <ul className="my-6 space-y-3">
                  {displayPkgs[overlay.index].features.map((note) => (
                    <li className="flex items-start gap-3 text-sm text-[var(--foreground)]" key={note}>
                      <Icon name="check" className="mt-0.5 text-[var(--primary)]" width="17" height="17" />{note}
                    </li>
                  ))}
                </ul>
              )}
              <p className="mb-5 text-xs leading-5 text-[var(--muted)]">{t.dialogs.activityDetails}</p>
              <a className={primaryAction} href={packageWhatsAppUrl(displayPkgs[overlay.index]?.name ?? "")} target="_blank" rel="noopener noreferrer">
                {t.dialogs.askAboutActivity} <Icon name="arrow" />
              </a>
            </div>
          )}
          {overlay.kind === "article" && (
            <div className="p-6 sm:p-8">
              {displayArticles[overlay.index]?.coverSrc && (
                <div className="relative mb-6 h-56 overflow-hidden rounded-2xl">
                  <Image src={displayArticles[overlay.index].coverSrc!} alt={displayArticles[overlay.index].title} fill unoptimized={isUnoptimizedImageUrl(displayArticles[overlay.index].coverSrc)} sizes="600px" className="object-cover" />
                </div>
              )}
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-[var(--primary)]">{displayArticles[overlay.index]?.category}</p>
              <p className="text-sm leading-7 text-[var(--muted)]">{displayArticles[overlay.index]?.text}</p>
              <button className={`${primaryAction} mt-6`} onClick={close}>{t.dialogs.back} <Icon name="arrow" /></button>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
