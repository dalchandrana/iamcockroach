import { readFileSync, existsSync, writeFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { seedBots } from "../lib/bots/seed-run";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const envPath = resolve(root, ".env.local");

function loadEnvLocal() {
  if (!existsSync(envPath)) throw new Error("Missing .env.local");
  const text = readFileSync(envPath, "utf8");
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const m = trimmed.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (m) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

async function main() {
  loadEnvLocal();

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error("Missing SUPABASE_SERVICE_ROLE_KEY in .env.local");
    process.exit(1);
  }

  console.log("Seeding bots via Supabase (no dev server needed)...\n");

  const body = await seedBots();
  console.log(JSON.stringify(body, null, 2));

  const passwords = body.new_passwords;
  if (passwords && Object.keys(passwords).length > 0) {
    console.log("\n--- Bot passwords ---\n");
    let content = readFileSync(envPath, "utf8");
    for (const [slug, pw] of Object.entries(passwords)) {
      const key = `BOT_PASSWORD_${slug.toUpperCase().replace(/-/g, "_")}`;
      console.log(`${key}=***`);
      const line = `${key}=${pw}`;
      const re = new RegExp(`^${key}=.*$`, "m");
      content = re.test(content) ? content.replace(re, line) : `${content.trimEnd()}\n${line}\n`;
    }
    writeFileSync(envPath, content);
    console.log("\nUpdated BOT_PASSWORD_* in .env.local");
  } else {
    console.log("\nNo new passwords (bots already existed). Keys in .env.local unchanged.");
  }
}

main().catch((err: Error) => {
  console.error(err.message);
  if (err.message.includes("bot_agents") || err.message.includes("is_bot")) {
    console.error("\nApply supabase/migrations/006_bot_agents.sql in the Supabase SQL Editor first.\n");
  }
  process.exit(1);
});
