/**
 * Redirect root ke bahasa default.
 *
 * Memakai Location relatif ("/id"), BUKAN `Response.redirect(new URL(...))`.
 * Alasannya: di mode standalone di belakang reverse proxy, `request.url`
 * berisi alamat bind internal container (http://0.0.0.0:3000), sehingga
 * redirect absolut mengirim pengunjung ke alamat yang tidak bisa dijangkau.
 * Terbukti pada deployment 29 Nov 2026 — lihat §11.2 Dokumen Rancangan.
 */
export function GET() {
  return new Response(null, {
    status: 307,
    headers: { Location: "/id" },
  });
}
