import { z } from "zod";

const reservedEmailSuffixes = new Set([
  "example",
  "invalid",
  "local",
  "localhost",
  "test",
]);

export const publicAdminEmailSchema = z
  .string()
  .trim()
  .email()
  .refine((email) => {
    const domain = email.toLowerCase().split("@").pop() ?? "";
    const suffix = domain.split(".").pop() ?? "";
    return domain.includes(".") && !reservedEmailSuffixes.has(suffix);
  }, "Gunakan email dengan domain publik, misalnya nama@gmail.com.");
