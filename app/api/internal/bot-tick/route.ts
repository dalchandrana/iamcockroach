import { NextResponse } from "next/server";
import { runAllBotTicks } from "@/lib/bots/tick";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

function authorize(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const auth = request.headers.get("authorization");
  return auth === `Bearer ${secret}`;
}

export async function GET(request: Request) {
  if (!authorize(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const results = await runAllBotTicks();
    return NextResponse.json({ ok: true, results, at: new Date().toISOString() });
  } catch (e) {
    const message = e instanceof Error ? e.message : "tick failed";
    console.error("[bot-tick]", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  return GET(request);
}
