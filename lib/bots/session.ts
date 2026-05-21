import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { BotAgent } from "./types";

function slugToEnvKey(slug: string): string {
  return slug.toUpperCase().replace(/-/g, "_");
}

export function getBotPassword(slug: string): string {
  const key = `BOT_PASSWORD_${slugToEnvKey(slug)}`;
  const password = process.env[key];
  if (!password) {
    throw new Error(`Missing env ${key} for bot ${slug}`);
  }
  return password;
}

export async function createBotClient(bot: BotAgent): Promise<SupabaseClient> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const password = getBotPassword(bot.slug);

  const client = createClient(url, anonKey, {
    auth: { autoRefreshToken: true, persistSession: false },
  });

  const { error } = await client.auth.signInWithPassword({
    email: bot.credentials_email,
    password,
  });

  if (error) {
    throw new Error(`Bot sign-in failed (${bot.slug}): ${error.message}`);
  }

  return client;
}
