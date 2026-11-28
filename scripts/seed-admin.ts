import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "../src/db";
import { adminUsers } from "../src/db/schema";
import { publicAdminEmailSchema } from "../src/lib/admin-email";

async function main() {
  const name = process.env.ADMIN_SEED_NAME ?? "Administrator";
  const configuredEmail = process.env.ADMIN_SEED_EMAIL;
  if (!configuredEmail) {
    throw new Error("Isi ADMIN_SEED_EMAIL dengan alamat email yang Anda miliki.");
  }
  const email = publicAdminEmailSchema.parse(configuredEmail).toLowerCase();
  const password = process.env.ADMIN_SEED_PASSWORD;

  const [legacyAdmin] = await db
    .select({ id: adminUsers.id })
    .from(adminUsers)
    .where(eq(adminUsers.email, "admin@citumang.local"))
    .limit(1);

  if (legacyAdmin) {
    const [emailOwner] = await db
      .select({ id: adminUsers.id })
      .from(adminUsers)
      .where(eq(adminUsers.email, email))
      .limit(1);
    if (emailOwner) {
      throw new Error(`Email ${email} sudah digunakan akun admin lain.`);
    }

    await db
      .update(adminUsers)
      .set({ email, updatedAt: new Date() })
      .where(eq(adminUsers.id, legacyAdmin.id));
    console.log(`Updated admin email: ${email}`);
    return;
  }

  if (!password || password.length < 8) {
    throw new Error("Isi ADMIN_SEED_PASSWORD dengan minimal 8 karakter.");
  }

  const [existing] = await db
    .select({ id: adminUsers.id })
    .from(adminUsers)
    .where(eq(adminUsers.email, email))
    .limit(1);

  if (existing) {
    const passwordHash = await bcrypt.hash(password, 12);
    await db
      .update(adminUsers)
      .set({ name, passwordHash, active: true, updatedAt: new Date() })
      .where(eq(adminUsers.id, existing.id));
    console.log(`Updated admin: ${email}`);
  } else {
    const passwordHash = await bcrypt.hash(password, 12);
    await db.insert(adminUsers).values({ name, email, passwordHash });
    console.log(`Created admin: ${email}`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
