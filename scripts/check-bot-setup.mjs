#!/usr/bin/env node
/**
 * Run: node scripts/check-bot-setup.mjs
 * Loads .env.local from project root.
 */
import { readFileSync, existsSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { createClient } from "@supabase/supabase-js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const envPath = resolve(root, ".env.local");

function loadEnv() {
  if (!existsSync(envPath)) {
    console.error("Missing .env.local");
    process.exit(1);
  }
  const text = readFileSync(envPath, "utf8");
  for (const line of text.split("\n")) {
    const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (m) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const required = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "ANTHROPIC_API_KEY",
  "CRON_SECRET",
  "BOT_SYSTEM_ENABLED",
  "BOT_MODEL",
];

const botPasswords = [
  "BOT_PASSWORD_ARJUN_DEV",
  "BOT_PASSWORD_PRIYA_INK",
  "BOT_PASSWORD_ROHAN_MEME",
  "BOT_PASSWORD_MEERA_CAREER",
  "BOT_PASSWORD_KABIR_ART",
];

loadEnv();

console.log("\n=== Env vars ===\n");
for (const key of required) {
  console.log(process.env[key] ? `  OK  ${key}` : `  MISSING  ${key}`);
}
console.log("\n=== Bot passwords (after seed) ===\n");
for (const key of botPasswords) {
  console.log(process.env[key] ? `  OK  ${key}` : `  MISSING  ${key}`);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) process.exit(1);

const admin = createClient(url, key);

const { error: botErr } = await admin.from("bot_agents").select("slug").limit(1);
console.log("\n=== Database ===\n");
console.log(
  botErr
    ? `  MIGRATION NEEDED  bot_agents: ${botErr.message}`
    : "  OK  bot_agents table exists"
);

const { error: profileErr } = await admin.from("profiles").select("is_bot").limit(1);
console.log(
  profileErr
    ? `  MIGRATION NEEDED  profiles.is_bot: ${profileErr.message}`
    : "  OK  profiles.is_bot column exists"
);

const { data: bots, error: listErr } = await admin.from("bot_agents").select("slug, status");
if (!listErr) {
  console.log(`\n=== Seeded bots: ${bots?.length ?? 0} ===\n`);
  bots?.forEach((b) => console.log(`  - ${b.slug} (${b.status})`));
}

console.log("");
