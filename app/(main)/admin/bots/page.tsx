import { createServiceClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const ADMIN_IDS = (process.env.BOT_ADMIN_USER_IDS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

export default async function AdminBotsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || ADMIN_IDS.length === 0 || !ADMIN_IDS.includes(user.id)) {
    redirect("/");
  }

  const admin = createServiceClient();
  type BotRow = {
    id: string;
    slug: string;
    display_name: string;
    status: string;
    model: string;
  };
  type LogRow = {
    bot_id: string;
    action_type: string;
    outcome: string;
    confidence: number | null;
    reason: string | null;
    created_at: string;
  };

  const { data: botsData } = await admin
    .from("bot_agents")
    .select("id, slug, display_name, status, model, profile_id, created_at")
    .order("slug");
  const bots = botsData as BotRow[] | null;

  const { data: logsData } = await admin
    .from("bot_action_log")
    .select("bot_id, action_type, outcome, confidence, reason, created_at")
    .order("created_at", { ascending: false })
    .limit(40);
  const recentLogs = logsData as LogRow[] | null;

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div>
        <h1 className="font-syne text-2xl font-bold">Bot operations</h1>
        <p className="text-muted text-sm mt-1">
          Internal only. Cron: every 10 min via Vercel → /api/internal/bot-tick
        </p>
      </div>

      <section>
        <h2 className="font-semibold mb-3">Agents ({bots?.length ?? 0})</h2>
        <div className="border border-border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface">
              <tr>
                <th className="text-left p-3">Slug</th>
                <th className="text-left p-3">Status</th>
                <th className="text-left p-3">Model</th>
              </tr>
            </thead>
            <tbody>
              {bots?.map((b) => (
                <tr key={b.id} className="border-t border-border">
                  <td className="p-3">{b.slug}</td>
                  <td className="p-3">{b.status}</td>
                  <td className="p-3 font-mono text-xs">{b.model}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="font-semibold mb-3">Recent actions</h2>
        <ul className="space-y-2 text-sm">
          {recentLogs?.map((log, i) => (
            <li key={i} className="border border-border rounded p-3">
              <span className="text-muted">{new Date(log.created_at).toLocaleString()}</span>
              {" · "}
              <span className="font-mono">{log.action_type}</span>
              {" · "}
              <span>{log.outcome}</span>
              {log.reason && <p className="text-muted mt-1">{log.reason}</p>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
