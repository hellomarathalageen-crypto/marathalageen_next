import "dotenv/config";
import { defineConfig } from "prisma/config";

function resolveMigrationUrl(): string {
  const raw = process.env["DIRECT_URL"] || process.env["DATABASE_URL"] || "";
  if (!raw) {
    return "postgresql://postgres:postgres@localhost:5432/postgres";
  }

  // Convert IPv6-only Supabase direct host to IPv4 session pooler (port 5432) for Prisma CLI DDL
  if (raw.includes("db.nhyoklrxsllmgweswyck.supabase.co")) {
    return raw
      .replace("db.nhyoklrxsllmgweswyck.supabase.co:6543", "aws-0-ap-southeast-1.pooler.supabase.com:5432")
      .replace("db.nhyoklrxsllmgweswyck.supabase.co:5432", "aws-0-ap-southeast-1.pooler.supabase.com:5432")
      .replace("db.nhyoklrxsllmgweswyck.supabase.co", "aws-0-ap-southeast-1.pooler.supabase.com:5432")
      .replace("postgres:", "postgres.nhyoklrxsllmgweswyck:")
      .replace(/[?&]pgbouncer=true/, "");
  }

  return raw;
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: resolveMigrationUrl(),
  },
});
