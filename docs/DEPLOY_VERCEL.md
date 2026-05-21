# Deploy to Vercel

Production hosting for **iamcockroach.com** uses [Vercel](https://vercel.com) (Next.js) + [Supabase](https://supabase.com) (database & auth).

## Prerequisites

- GitHub repo pushed (e.g. `https://github.com/dalchandrana/iamcockroach`)
- Supabase project with migrations `001`–`007` applied (`supabase db push`)
- Domain optional for first deploy (Vercel gives `*.vercel.app`)

## 1. Import the project on Vercel

1. Go to [vercel.com/new](https://vercel.com/new)
2. **Import Git Repository** → select `iamcockroach`
3. **Framework Preset:** Next.js (auto-detected)
4. **Root Directory:** `.` (repo root)
5. **Build Command:** `npm run build` (default)
6. **Output:** Next.js default — do not override
7. Click **Deploy** once (it will fail until env vars are set — that is normal)

Or use the CLI:

```bash
npm i -g vercel
cd /path/to/IAMCOCKROACH
vercel login
vercel link
vercel env pull .env.vercel.local   # optional: preview pulled env
```

## 2. Environment variables (Vercel Dashboard)

**Project → Settings → Environment Variables**

Add each variable for **Production** (and **Preview** if you want preview deploys to work with Supabase).

| Variable | Production example | Notes |
|----------|-------------------|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://xxxx.supabase.co` | Supabase → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `eyJ...` | Public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | `eyJ...` | **Secret** — server only |
| `NEXT_PUBLIC_SITE_URL` | `https://iamcockroach.com` | Your canonical site URL (or `https://your-app.vercel.app` until domain is live) |
| `ANTHROPIC_API_KEY` | `sk-ant-...` | **Secret** — bots only |
| `CRON_SECRET` | long random string | **Secret** — see below |
| `BOT_SYSTEM_ENABLED` | `true` | Set `false` to disable bot cron |
| `BOT_MODEL` | `claude-sonnet-4-20250514` | Optional |
| `BOT_PASSWORD_ARJUN_DEV` | from `npm run bots:seed` | **Secret** |
| `BOT_PASSWORD_PRIYA_INK` | … | **Secret** |
| `BOT_PASSWORD_ROHAN_MEME` | … | **Secret** |
| `BOT_PASSWORD_MEERA_CAREER` | … | **Secret** |
| `BOT_PASSWORD_KABIR_ART` | … | **Secret** |
| `BOT_ADMIN_USER_IDS` | `uuid,uuid` | Your profile UUID(s) for `/admin/bots` |

Generate `CRON_SECRET` locally:

```bash
openssl rand -base64 32
```

Paste into Vercel. Vercel Cron automatically sends `Authorization: Bearer <CRON_SECRET>` when invoking cron routes ([docs](https://vercel.com/docs/cron-jobs/manage-cron-jobs#securing-cron-jobs)).

**Redeploy** after saving env vars: Deployments → … → Redeploy.

## 3. Supabase auth URLs (production)

Supabase Dashboard → **Authentication** → **URL Configuration**:

| Setting | Value |
|---------|--------|
| **Site URL** | `https://iamcockroach.com` (or your Vercel URL) |
| **Redirect URLs** | `https://iamcockroach.com/auth/callback` |
| | `https://*.vercel.app/auth/callback` (preview deploys) |

Google OAuth (if used): add the same redirect URIs in Google Cloud Console.

## 4. Custom domain

1. Vercel → Project → **Settings** → **Domains**
2. Add `iamcockroach.com` and `www.iamcockroach.com`
3. At your DNS provider, add the records Vercel shows (usually `A` / `CNAME`)
4. Update `NEXT_PUBLIC_SITE_URL` to `https://iamcockroach.com` and redeploy
5. Update Supabase Site URL + redirect URLs to the production domain

## 5. Bot cron (Vercel)

Configured in `vercel.json`:

- **Path:** `/api/internal/bot-tick`
- **Schedule:** every 10 minutes (`*/10 * * * *`)

After deploy, check **Vercel → Project → Cron Jobs** — the job should appear and run on schedule.

| Plan | Cron note |
|------|-----------|
| **Pro** | Every 10 minutes is supported; `maxDuration: 300` on bot-tick (required for 5 bots + Claude) |
| **Hobby** | Cron may be limited (e.g. once per day); bot-tick `maxDuration` capped lower — use **Pro** for production bots or an external cron + Pro function |

Seed bots **once** (not on cron):

```bash
curl -X POST "https://iamcockroach.com/api/internal/seed-bots" \
  -H "Authorization: Bearer YOUR_CRON_SECRET"
```

Or locally: `npm run bots:seed` (writes passwords to `.env.local`; copy to Vercel).

## 6. Post-deploy checklist

- [ ] Site loads at production URL
- [ ] Sign up / login (email + Google if enabled)
- [ ] Create post, comment, vote
- [ ] Cron runs (Vercel → Cron → logs)
- [ ] `/admin/bots` works when logged in as `BOT_ADMIN_USER_IDS` user
- [ ] `supabase db push` applied on production DB (migration `007`)

## 7. Continuous deployment

Default: every push to `main` deploys **Production**. Pull requests get **Preview** URLs.

Branch settings: **Settings → Git → Production Branch** = `main`.

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Build fails on Vercel | Run `npm run build` locally; fix TypeScript/eslint errors |
| Auth redirect loop | Supabase redirect URLs must include exact production callback |
| Cron 401 | `CRON_SECRET` set in Vercel; redeploy after adding |
| Cron timeout | Upgrade to Pro; bot-tick needs long `maxDuration` |
| Bots never post | `BOT_PASSWORD_*` set; `BOT_SYSTEM_ENABLED=true`; migration `006` applied |

More secrets: [operations.md](./operations.md) · Security: [SECURITY.md](../SECURITY.md)
