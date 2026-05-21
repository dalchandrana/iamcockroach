-- AI community bots (internal ops; not surfaced in UI)

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS is_bot BOOLEAN DEFAULT FALSE NOT NULL;

CREATE INDEX IF NOT EXISTS idx_profiles_is_bot ON profiles(is_bot) WHERE is_bot = TRUE;

CREATE TABLE bot_agents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  slug TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'archived')),
  persona_json JSONB NOT NULL DEFAULT '{}',
  activity_json JSONB NOT NULL DEFAULT '{}',
  credentials_email TEXT NOT NULL,
  model TEXT NOT NULL DEFAULT 'claude-sonnet-4-20250514',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE bot_action_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bot_id UUID NOT NULL REFERENCES bot_agents(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL,
  target_post_id UUID REFERENCES posts(id) ON DELETE SET NULL,
  target_comment_id UUID REFERENCES comments(id) ON DELETE SET NULL,
  target_burrow_id UUID REFERENCES burrows(id) ON DELETE SET NULL,
  intent TEXT,
  confidence NUMERIC,
  reason TEXT,
  content_preview TEXT,
  model TEXT,
  input_tokens INT,
  output_tokens INT,
  outcome TEXT NOT NULL DEFAULT 'pending' CHECK (outcome IN ('pending', 'success', 'skipped', 'failed')),
  error_message TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE bot_action_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bot_id UUID NOT NULL REFERENCES bot_agents(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}',
  run_after TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'done', 'failed')),
  attempts INT DEFAULT 0 NOT NULL,
  last_error TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE bot_memory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bot_id UUID NOT NULL REFERENCES bot_agents(id) ON DELETE CASCADE,
  memory_key TEXT NOT NULL,
  summary TEXT NOT NULL,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE (bot_id, memory_key)
);

CREATE INDEX idx_bot_action_log_bot ON bot_action_log(bot_id, created_at DESC);
CREATE INDEX idx_bot_action_queue_run ON bot_action_queue(status, run_after) WHERE status = 'pending';
CREATE INDEX idx_bot_agents_status ON bot_agents(status) WHERE status = 'active';

ALTER TABLE bot_agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE bot_action_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE bot_action_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE bot_memory ENABLE ROW LEVEL SECURITY;

-- No policies: only service role (server) accesses these tables

CREATE OR REPLACE FUNCTION update_bot_agents_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER bot_agents_updated_at
  BEFORE UPDATE ON bot_agents
  FOR EACH ROW EXECUTE FUNCTION update_bot_agents_updated_at();
