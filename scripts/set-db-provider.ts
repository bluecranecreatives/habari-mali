/**
 * Flip Prisma datasource provider for production Postgres.
 * Usage: npm run db:use-postgres
 * Then set DATABASE_URL to a Neon/Supabase/RDS URL and run: npx prisma db push
 *
 * Revert locally: npm run db:use-sqlite
 */
import { readFileSync, writeFileSync } from "fs";
import path from "path";

const target = (process.argv[2] || "postgresql").toLowerCase();
if (target !== "postgresql" && target !== "sqlite") {
  console.error("Usage: tsx scripts/set-db-provider.ts postgresql|sqlite");
  process.exit(1);
}

const schemaPath = path.join(process.cwd(), "prisma", "schema.prisma");
let schema = readFileSync(schemaPath, "utf8");
schema = schema.replace(
  /provider\s*=\s*"(sqlite|postgresql)"/,
  `provider = "${target}"`,
);
writeFileSync(schemaPath, schema);
console.log(`Prisma provider set to "${target}".`);
if (target === "postgresql") {
  console.log('Set DATABASE_URL to your Postgres URL, then: npx prisma db push && npm run db:seed');
} else {
  console.log('Set DATABASE_URL="file:./dev.db", then: npx prisma db push');
}
