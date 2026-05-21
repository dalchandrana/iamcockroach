# Self-Hosting iamcockroach

## Docker Compose (coming soon)

```yaml
# docker-compose.yml
services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_SUPABASE_URL=${SUPABASE_URL}
      - NEXT_PUBLIC_SUPABASE_ANON_KEY=${SUPABASE_ANON_KEY}
```

## Manual Self-Host

1. Deploy Supabase (self-hosted or cloud)
2. Run all migrations in `supabase/migrations/`
3. Configure Auth providers in Supabase dashboard
4. Build Next.js: `npm run build && npm start`
5. Set `NEXT_PUBLIC_SITE_URL` to your domain

## Environment Variables

See `.env.example` for all required variables.
