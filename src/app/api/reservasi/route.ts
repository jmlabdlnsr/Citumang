/**
 * POST /api/reservasi — satu-satunya jalur tulis anonim ke database (§6.5).
 * Rate limit: 5 permintaan per 10 menit per IP.
 * Dipakai sebagai skenario beban utama JMeter Skenario C (§9.2).
 */

import { db } from "@/db";
import { packages, reservations } from "@/db/schema";
import { checkRateLimit } from "@/lib/rate-limit";
import { eq } from "drizzle-orm";
import { z } from "zod";

export const dynamic = "force-dynamic";

const reservasiSchema = z.object({
  guestName: z.string().trim().min(2).max(100),
  // Telepon WAJIB sejak 29 Nov 2026: reservasi tanpa kontak tidak dapat
  // ditindaklanjuti pengelola (masukan Jamal). Validasi klien tidak cukup —
  // endpoint ini terbuka untuk siapa saja, jadi aturannya ditegakkan di sini.
  guestPhone: z
    .string()
    .trim()
    .min(9, "Nomor telepon minimal 9 digit")
    .max(30)
    .regex(/^[\d+()\s-]+$/, "Nomor telepon hanya boleh berisi angka dan tanda +()- "),
  guestEmail: z.string().trim().email().max(255).optional().or(z.literal("")),
  visitDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
  guestCount: z.coerce.number().int().min(1).max(200),
  packageId: z.coerce.number().int().positive().optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

function generateKode(): string {
  const dateStr = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" })
    .format(new Date())
    .replace(/-/g, "");
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `CTM-${dateStr}-${rand}`;
}

export async function POST(request: Request) {
  // ── Rate limiting ────────────────────────────────────────────────────────
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0].trim() : "unknown";
  const rl = checkRateLimit(ip, 5, 10 * 60 * 1000);

  if (!rl.allowed) {
    return Response.json(
      { error: "Terlalu banyak permintaan. Coba lagi dalam beberapa menit." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil((rl.resetAt - Date.now()) / 1000)),
        },
      },
    );
  }

  // ── Parse body ────────────────────────────────────────────────────────────
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Format permintaan tidak valid." }, { status: 400 });
  }

  const parsed = reservasiSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Data tidak valid.", details: parsed.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const data = parsed.data;

  // ── Validasi tanggal (harus hari ini atau setelahnya, zona Asia/Jakarta) ──
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(
    new Date(),
  );
  if (data.visitDate < today) {
    return Response.json(
      { error: "Tanggal kunjungan harus hari ini atau setelahnya." },
      { status: 422 },
    );
  }

  // ── Validasi paket (opsional) ─────────────────────────────────────────────
  const packageId =
    data.packageId && typeof data.packageId === "number" ? data.packageId : null;
  if (packageId) {
    const [pkg] = await db
      .select({ id: packages.id })
      .from(packages)
      .where(eq(packages.id, packageId))
      .limit(1);
    if (!pkg) {
      return Response.json(
        { error: "Paket wisata tidak ditemukan." },
        { status: 422 },
      );
    }
  }

  // ── Simpan ke database, dengan kode unik ──────────────────────────────────
  //
  // Pola "cek dulu lalu simpan" punya celah balapan: dua permintaan bersamaan
  // bisa sama-sama lolos pengecekan lalu sama-sama menyimpan. Peluangnya kecil,
  // tetapi uji beban §9.2 skenario C justru menembak endpoint ini secara
  // bersamaan, sehingga peluangnya naik. Karena itu kita langsung menyimpan dan
  // menangani pelanggaran unique constraint dari database — satu-satunya pihak
  // yang benar-benar tahu kode mana yang sudah dipakai. Cara ini juga menghemat
  // satu query SELECT per permintaan.
  const UNIQUE_VIOLATION = "23505";
  let kodeReservasi = "";

  for (let attempt = 0; attempt < 5; attempt++) {
    kodeReservasi = generateKode();
    try {
      await db.insert(reservations).values({
        kodeReservasi,
        guestName: data.guestName,
        guestPhone: data.guestPhone,
        guestEmail: data.guestEmail || null,
        visitDate: new Date(data.visitDate + "T12:00:00+07:00"),
        guestCount: data.guestCount,
        packageId,
        notes: data.notes || null,
      });
      return Response.json({ kodeReservasi }, { status: 201 });
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === UNIQUE_VIOLATION) continue; // kode bentrok — coba kode lain
      console.error("[reservasi] gagal menyimpan:", error);
      return Response.json(
        { error: "Gagal menyimpan reservasi. Silakan coba lagi." },
        { status: 500 },
      );
    }
  }

  console.error("[reservasi] gagal membuat kode unik setelah 5 percobaan");
  return Response.json(
    { error: "Gagal membuat kode reservasi. Silakan coba lagi." },
    { status: 500 },
  );
}
