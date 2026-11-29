"use client";

/**
 * Form reservasi publik — satu-satunya jalur tulis anonim ke database (§6.5).
 *
 * Versi sebelumnya hanya mengirim nama, tanggal, dan jumlah peserta, sehingga
 * reservasi bisa masuk tanpa kontak apa pun dan tidak berguna bagi pengelola
 * (masukan Jamal, 29 Nov 2026). Form ini mengirim seluruh field yang memang
 * sudah diterima API: telepon, email, paket, dan catatan.
 *
 * Validasi di sini hanya untuk kenyamanan pengguna. Validasi yang mengikat
 * tetap di sisi server (Zod pada /api/reservasi) — tidak boleh ada asumsi
 * bahwa klien sudah menyaring data.
 */

import { useRef, useState, type FormEvent } from "react";
import { messages, type Locale } from "@/lib/messages";
import type { PublicPackage } from "@/lib/queries";

const field =
  "w-full rounded-lg border border-[#d9dbd2] bg-white px-4 py-3 text-sm text-[#142720] outline-none transition focus:border-[#e9a16e] focus:ring-2 focus:ring-[#e9a16e]/30";
const fieldError = "border-[#c0392b] focus:border-[#c0392b] focus:ring-[#c0392b]/25";
const labelStyle = "mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-[#5b665f]";
const errorText = "mt-1.5 text-xs font-medium text-[#c0392b]";

export default function ReservationForm({
  locale,
  packages = [],
}: {
  locale: Locale;
  packages?: PublicPackage[];
}) {
  const t = messages[locale].reservation;

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [date, setDate] = useState("");
  const [people, setPeople] = useState("2");
  const [packageId, setPackageId] = useState("");
  const [notes, setNotes] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");
  const [kodeReservasi, setKodeReservasi] = useState("");
  const [copied, setCopied] = useState("");

  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const peopleRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  // Tanggal "hari ini" dihitung pada zona Asia/Jakarta, bukan zona browser —
  // supaya pengunjung dari zona lain tidak tertolak atau terlewat sehari.
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  function validate() {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = t.nameRequired;

    const digits = phone.replace(/\D/g, "");
    if (!phone.trim()) next.phone = t.phoneRequired;
    else if (digits.length < 9 || digits.length > 20) next.phone = t.phoneInvalid;

    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      next.email = t.emailInvalid;

    if (!date || date < today) next.date = t.dateInvalid;

    if (!/^\d+$/.test(people) || Number(people) < 1 || Number(people) > 200)
      next.people = t.peopleInvalid;

    return next;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = validate();
    setErrors(next);

    if (Object.keys(next).length) {
      const firstRef = next.name
        ? nameRef
        : next.phone
          ? phoneRef
          : next.email
            ? emailRef
            : next.date
              ? dateRef
              : peopleRef;
      firstRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setApiError("");

    try {
      const res = await fetch("/api/reservasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestName: name.trim(),
          guestPhone: phone.trim(),
          guestEmail: email.trim(),
          visitDate: date,
          guestCount: Number(people),
          packageId: packageId || "",
          notes: notes.trim(),
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as { kodeReservasi: string };
        setKodeReservasi(data.kodeReservasi);
      } else if (res.status === 429) {
        setApiError(t.rateLimited);
      } else {
        setApiError(t.apiError);
      }
    } catch {
      setApiError(t.apiError);
    } finally {
      setSubmitting(false);
    }
  }

  async function copyKode() {
    try {
      await navigator.clipboard.writeText(kodeReservasi);
      setCopied(t.copySuccess);
    } catch {
      setCopied(t.copyFailure);
    }
  }

  function reset() {
    setName("");
    setPhone("");
    setEmail("");
    setDate("");
    setPeople("2");
    setPackageId("");
    setNotes("");
    setErrors({});
    setApiError("");
    setKodeReservasi("");
    setCopied("");
  }

  // ─── Tampilan setelah berhasil ────────────────────────────────────────────
  if (kodeReservasi) {
    return (
      <div
        className="rounded-2xl border border-[#cfd8cf] bg-white p-7 sm:p-9"
        role="status"
        aria-live="polite"
      >
        <p className="text-sm font-semibold text-[#2f6b4f]">{t.success}</p>
        <p className={`${labelStyle} mt-6`}>{t.kodeLabel}</p>
        <p className="font-mono text-2xl font-bold tracking-wider text-[#142720]">
          {kodeReservasi}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={copyKode}
            className="rounded-lg bg-[#142720] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1d3a2e]"
          >
            {t.copy}
          </button>
          <button
            type="button"
            onClick={reset}
            className="rounded-lg border border-[#cfd8cf] px-5 py-2.5 text-sm font-semibold text-[#142720] transition hover:bg-[#f1f3ed]"
          >
            {t.newReservation}
          </button>
        </div>

        {copied ? (
          <p className="mt-3 text-xs text-[#5b665f]" aria-live="polite">
            {copied}
          </p>
        ) : null}

        <p className="mt-6 border-t border-[#e4e7df] pt-4 text-xs leading-5 text-[#5b665f]">
          {t.disclaimer}
        </p>
      </div>
    );
  }

  // ─── Form ─────────────────────────────────────────────────────────────────
  return (
    <form
      onSubmit={submit}
      noValidate
      className="rounded-2xl border border-[#cfd8cf] bg-white p-7 sm:p-9"
    >
      <p className="mb-7 text-sm leading-6 text-[#5b665f]">{t.intro}</p>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={labelStyle} htmlFor="res-name">
            {t.name}
          </label>
          <input
            id="res-name"
            ref={nameRef}
            className={`${field} ${errors.name ? fieldError : ""}`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.namePlaceholder}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "res-name-err" : undefined}
            autoComplete="name"
          />
          {errors.name ? (
            <p className={errorText} id="res-name-err">
              {errors.name}
            </p>
          ) : null}
        </div>

        <div>
          <label className={labelStyle} htmlFor="res-phone">
            {t.phone}
          </label>
          <input
            id="res-phone"
            ref={phoneRef}
            type="tel"
            inputMode="tel"
            className={`${field} ${errors.phone ? fieldError : ""}`}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={t.phonePlaceholder}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? "res-phone-err" : undefined}
            autoComplete="tel"
          />
          {errors.phone ? (
            <p className={errorText} id="res-phone-err">
              {errors.phone}
            </p>
          ) : null}
        </div>

        <div>
          <label className={labelStyle} htmlFor="res-email">
            {t.email}
          </label>
          <input
            id="res-email"
            ref={emailRef}
            type="email"
            className={`${field} ${errors.email ? fieldError : ""}`}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t.emailPlaceholder}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "res-email-err" : undefined}
            autoComplete="email"
          />
          {errors.email ? (
            <p className={errorText} id="res-email-err">
              {errors.email}
            </p>
          ) : null}
        </div>

        <div>
          <label className={labelStyle} htmlFor="res-date">
            {t.date}
          </label>
          <input
            id="res-date"
            ref={dateRef}
            type="date"
            min={today}
            className={`${field} ${errors.date ? fieldError : ""}`}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-invalid={Boolean(errors.date)}
            aria-describedby={errors.date ? "res-date-err" : undefined}
          />
          {errors.date ? (
            <p className={errorText} id="res-date-err">
              {errors.date}
            </p>
          ) : null}
        </div>

        <div>
          <label className={labelStyle} htmlFor="res-people">
            {t.people}
          </label>
          <input
            id="res-people"
            ref={peopleRef}
            type="number"
            min={1}
            max={200}
            inputMode="numeric"
            className={`${field} ${errors.people ? fieldError : ""}`}
            value={people}
            onChange={(e) => setPeople(e.target.value)}
            aria-invalid={Boolean(errors.people)}
            aria-describedby={errors.people ? "res-people-err" : undefined}
          />
          {errors.people ? (
            <p className={errorText} id="res-people-err">
              {errors.people}
            </p>
          ) : null}
        </div>

        {packages.length > 0 ? (
          <div className="sm:col-span-2">
            <label className={labelStyle} htmlFor="res-package">
              {t.packageLabel}
            </label>
            <select
              id="res-package"
              className={field}
              value={packageId}
              onChange={(e) => setPackageId(e.target.value)}
            >
              <option value="">{t.packagePlaceholder}</option>
              {packages.map((p) => (
                <option key={p.id} value={p.id}>
                  {locale === "id" ? p.nameId : p.nameEn}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <div className="sm:col-span-2">
          <label className={labelStyle} htmlFor="res-notes">
            {t.notes}
          </label>
          <textarea
            id="res-notes"
            rows={3}
            maxLength={500}
            className={`${field} resize-y`}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t.notesPlaceholder}
          />
        </div>
      </div>

      {apiError ? (
        <p className={`${errorText} mt-5`} role="alert">
          {apiError}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="mt-7 w-full rounded-lg bg-[#142720] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#1d3a2e] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {submitting ? t.submitting : t.submit}
      </button>

      <p className="mt-5 border-t border-[#e4e7df] pt-4 text-xs leading-5 text-[#5b665f]">
        {t.disclaimer}
      </p>
    </form>
  );
}
