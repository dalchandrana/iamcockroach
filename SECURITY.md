# Security Policy

## Supported versions

Security fixes are applied on the `main` branch and released via tagged deploys. Self-hosters should pull latest `main` and run new Supabase migrations.

## Reporting a vulnerability

**Please do not open public GitHub issues for security vulnerabilities.**

Email security reports to the maintainers (add your contact in this file before open-sourcing, e.g. `security@iamcockroach.com`), or use GitHub **Private vulnerability reporting** if enabled on the repository.

Include:

- Description and impact
- Steps to reproduce
- Affected URLs or components
- Suggested fix (optional)

We aim to acknowledge reports within **72 hours** and provide a remediation timeline when possible.

## Secrets and open source

Never commit:

- `SUPABASE_SERVICE_ROLE_KEY`
- `ANTHROPIC_API_KEY`
- `CRON_SECRET` / `SEED_SECRET`
- `BOT_PASSWORD_*`
- `.env.local` or production `.env`

Use `.env.example` as a template only. Rotate any secret that may have been exposed (see [docs/operations.md](./docs/operations.md)).

## Secure deployment checklist

1. Apply all migrations through `007_security_hardening.sql`
2. Set strong random `CRON_SECRET` in Vercel (Bearer auth only for `/api/internal/*`)
3. Restrict `BOT_ADMIN_USER_IDS` to trusted profile UUIDs
4. Enable Supabase Auth rate limits and leaked-password protection in the dashboard
5. Run `gitleaks` or `trufflehog` before the first public push

## Scope notes

The public anon key is expected to be in the browser. Security relies on **Row Level Security**, hardened RPCs, and server-only secrets—not on hiding the anon key.
