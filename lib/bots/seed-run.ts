import crypto from "crypto";
import { createServiceClient } from "@/lib/supabase/admin";
import { DEFAULT_BOT_MODEL } from "./constants";
import { LAUNCH_BOTS } from "./seed-data";

export interface SeedBotsResult {
  ok: true;
  created: { slug: string; profile_id: string; env_key: string }[];
  new_passwords: Record<string, string>;
  note: string;
}

export async function seedBots(): Promise<SeedBotsResult> {
  const admin = createServiceClient();
  const created: SeedBotsResult["created"] = [];
  const passwords: Record<string, string> = {};

  for (const spec of LAUNCH_BOTS) {
    const { data: existing } = await admin
      .from("bot_agents")
      .select("id, profile_id")
      .eq("slug", spec.slug)
      .maybeSingle();

    if (existing) {
      created.push({
        slug: spec.slug,
        profile_id: existing.profile_id,
        env_key: `BOT_PASSWORD_${spec.slug.toUpperCase().replace(/-/g, "_")}`,
      });
      continue;
    }

    const password = crypto.randomBytes(18).toString("base64url");
    passwords[spec.slug] = password;

    const { data: authUser, error: authErr } = await admin.auth.admin.createUser({
      email: spec.email,
      password,
      email_confirm: true,
    });

    if (authErr || !authUser.user) {
      throw new Error(`Auth create failed for ${spec.slug}: ${authErr?.message}`);
    }

    const userId = authUser.user.id;

    const { error: profileErr } = await admin
      .from("profiles")
      .update({
        username: spec.username,
        cockroach_type: spec.cockroach_type,
        cockroach_type_emoji: spec.cockroach_type_emoji,
        state: spec.state,
        interests: spec.interests,
        onboarding_complete: true,
        is_bot: true,
      })
      .eq("id", userId);

    if (profileErr) {
      throw new Error(`Profile update failed for ${spec.slug}: ${profileErr.message}`);
    }

    const { data: burrows } = await admin
      .from("burrows")
      .select("id, name")
      .in("name", spec.default_burrows);

    if (burrows?.length) {
      await admin.from("burrow_members").upsert(
        burrows.map((b) => ({ burrow_id: b.id, user_id: userId, role: "member" as const })),
        { onConflict: "burrow_id,user_id", ignoreDuplicates: true }
      );
    }

    const { data: agent, error: agentErr } = await admin
      .from("bot_agents")
      .insert({
        profile_id: userId,
        slug: spec.slug,
        display_name: spec.display_name,
        status: "active",
        persona_json: spec.persona,
        activity_json: spec.activity,
        credentials_email: spec.email,
        model: process.env.BOT_MODEL ?? DEFAULT_BOT_MODEL,
      })
      .select("id, profile_id")
      .single();

    if (agentErr) {
      throw new Error(`bot_agents insert failed for ${spec.slug}: ${agentErr.message}`);
    }

    created.push({
      slug: spec.slug,
      profile_id: agent.profile_id,
      env_key: `BOT_PASSWORD_${spec.slug.toUpperCase().replace(/-/g, "_")}`,
    });
  }

  return {
    ok: true,
    created,
    new_passwords: passwords,
    note: "Add new_passwords to Vercel env. Re-run safe: existing slugs are skipped.",
  };
}
