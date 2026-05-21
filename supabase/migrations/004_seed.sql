-- Seed data (run after admin user exists in auth.users)
-- Replace ADMIN_USER_ID with actual UUID after first admin signup

-- Default burrows
INSERT INTO burrows (name, display_name, description, icon_emoji, banner_color, member_count) VALUES
  ('TheHive', 'The Hive', 'General discussion. Everything and nothing.', '🐝', '#1A1A1A', 0),
  ('TechCockroaches', 'Tech Cockroaches', 'Code, infra, AI, startups, gadgets', '💻', '#0D1B2A', 0),
  ('InkCockroaches', 'Ink Cockroaches', 'Journalism, RTI, writing, words that matter', '📝', '#1A0D00', 0),
  ('ArtCockroaches', 'Art Cockroaches', 'Design, music, dance, film, all things creative', '🎨', '#1A0A1A', 0),
  ('CareerSurvival', 'Career Survival', 'Jobs, resumes, interviews, freelancing, surviving the grind', '💼', '#0D1A0D', 0),
  ('PoliticalAntennae', 'Political Antennae', 'Politics, policy, power. No propaganda.', '📡', '#1A1A0D', 0),
  ('MentalMolting', 'Mental Molting', 'Burnout, anxiety, therapy, life. Be kind here.', '🧠', '#0D0D1A', 0),
  ('CockroachHumor', 'Cockroach Humor', 'Memes, satire, jokes. We laugh because we must.', '😂', '#1A0D0D', 0),
  ('IndiaUnfiltered', 'India Unfiltered', 'State-by-state, city-by-city. Raw India.', '🇮🇳', '#0D1A1A', 0),
  ('NewBorrows', 'New Borrows', 'Introduce yourself. Say hi. We don''t bite (much).', '🚪', '#141414', 0)
ON CONFLICT (name) DO NOTHING;

-- Default flairs for TheHive
INSERT INTO burrow_flairs (burrow_id, name, color)
SELECT id, unnest(ARRAY['Discussion', 'Question', 'Rant', 'News']), '#C45F00'
FROM burrows WHERE name = 'TheHive'
ON CONFLICT DO NOTHING;

-- Sample posts (only if profiles exist - skip in fresh install)
-- These will be inserted via seed script in lib/seed.ts for dev
