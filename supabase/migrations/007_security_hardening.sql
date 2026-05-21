-- Security hardening (P0 + P1 database changes)

-- Vote timestamps (for per-hour rate limits)
ALTER TABLE post_votes
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL;
ALTER TABLE comment_votes
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL;

-- ---------------------------------------------------------------------------
-- P0-1: Burrow join — members only; moderator only for burrow you created
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can join burrows" ON burrow_members;

CREATE POLICY "Users can join burrows"
  ON burrow_members FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND (
      role = 'member'
      OR (
        role = 'moderator'
        AND EXISTS (
          SELECT 1 FROM burrows b
          WHERE b.id = burrow_id AND b.created_by = auth.uid()
        )
      )
    )
  );

-- ---------------------------------------------------------------------------
-- P0-4: Burrow creation eligibility (7 days + survival score >= 10)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION check_burrow_creation_eligibility()
RETURNS TRIGGER AS $$
DECLARE
  v_score INT;
  v_created_at TIMESTAMPTZ;
BEGIN
  IF NEW.created_by IS NULL THEN
    RAISE EXCEPTION 'Burrow creator is required';
  END IF;

  SELECT survival_score, created_at INTO v_score, v_created_at
  FROM profiles WHERE id = NEW.created_by;

  IF v_score IS NULL OR v_score < 10 THEN
    RAISE EXCEPTION 'Need survival score of at least 10 to create a burrow';
  END IF;

  IF v_created_at IS NULL OR v_created_at > NOW() - INTERVAL '7 days' THEN
    RAISE EXCEPTION 'Account must be at least 7 days old to create a burrow';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS burrow_creation_gate ON burrows;
CREATE TRIGGER burrow_creation_gate
  BEFORE INSERT ON burrows
  FOR EACH ROW EXECUTE FUNCTION check_burrow_creation_eligibility();

-- ---------------------------------------------------------------------------
-- P0-2: Vote RPCs — caller must match p_user_id; rate limit votes
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION handle_vote_post(
  p_post_id UUID,
  p_user_id UUID,
  p_vote_type SMALLINT
)
RETURNS VOID AS $$
DECLARE
  v_existing SMALLINT;
  v_author_id UUID;
  v_recent_votes INT;
BEGIN
  IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_user_id THEN
    RAISE EXCEPTION 'Unauthorized vote';
  END IF;

  IF p_vote_type NOT IN (-1, 1) THEN
    RAISE EXCEPTION 'Invalid vote type';
  END IF;

  SELECT COUNT(*) INTO v_recent_votes
  FROM post_votes
  WHERE user_id = p_user_id AND created_at > NOW() - INTERVAL '1 hour';

  IF v_recent_votes >= 120 THEN
    RAISE EXCEPTION 'Rate limit exceeded: max 120 post votes per hour';
  END IF;

  SELECT author_id INTO v_author_id FROM posts WHERE id = p_post_id;
  IF v_author_id = p_user_id THEN
    RAISE EXCEPTION 'Cannot vote on own post';
  END IF;

  SELECT vote_type INTO v_existing FROM post_votes
  WHERE post_id = p_post_id AND user_id = p_user_id;

  IF v_existing IS NOT NULL THEN
    IF v_existing = p_vote_type THEN
      DELETE FROM post_votes WHERE post_id = p_post_id AND user_id = p_user_id;
    ELSE
      UPDATE post_votes SET vote_type = p_vote_type
      WHERE post_id = p_post_id AND user_id = p_user_id;
    END IF;
  ELSE
    INSERT INTO post_votes (post_id, user_id, vote_type)
    VALUES (p_post_id, p_user_id, p_vote_type);
  END IF;

  UPDATE posts SET
    upvotes = (SELECT COUNT(*) FROM post_votes WHERE post_id = p_post_id AND vote_type = 1),
    downvotes = (SELECT COUNT(*) FROM post_votes WHERE post_id = p_post_id AND vote_type = -1)
  WHERE id = p_post_id;

  PERFORM recalculate_post_hot_score(p_post_id);
  PERFORM update_survival_score((SELECT author_id FROM posts WHERE id = p_post_id));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION handle_vote_comment(
  p_comment_id UUID,
  p_user_id UUID,
  p_vote_type SMALLINT
)
RETURNS VOID AS $$
DECLARE
  v_existing SMALLINT;
  v_author_id UUID;
  v_recent_votes INT;
BEGIN
  IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_user_id THEN
    RAISE EXCEPTION 'Unauthorized vote';
  END IF;

  IF p_vote_type NOT IN (-1, 1) THEN
    RAISE EXCEPTION 'Invalid vote type';
  END IF;

  SELECT COUNT(*) INTO v_recent_votes
  FROM comment_votes
  WHERE user_id = p_user_id AND created_at > NOW() - INTERVAL '1 hour';

  IF v_recent_votes >= 120 THEN
    RAISE EXCEPTION 'Rate limit exceeded: max 120 comment votes per hour';
  END IF;

  SELECT author_id INTO v_author_id FROM comments WHERE id = p_comment_id;
  IF v_author_id = p_user_id THEN
    RAISE EXCEPTION 'Cannot vote on own comment';
  END IF;

  SELECT vote_type INTO v_existing FROM comment_votes
  WHERE comment_id = p_comment_id AND user_id = p_user_id;

  IF v_existing IS NOT NULL THEN
    IF v_existing = p_vote_type THEN
      DELETE FROM comment_votes WHERE comment_id = p_comment_id AND user_id = p_user_id;
    ELSE
      UPDATE comment_votes SET vote_type = p_vote_type
      WHERE comment_id = p_comment_id AND user_id = p_user_id;
    END IF;
  ELSE
    INSERT INTO comment_votes (comment_id, user_id, vote_type)
    VALUES (p_comment_id, p_user_id, p_vote_type);
  END IF;

  UPDATE comments SET
    upvotes = (SELECT COUNT(*) FROM comment_votes WHERE comment_id = p_comment_id AND vote_type = 1),
    downvotes = (SELECT COUNT(*) FROM comment_votes WHERE comment_id = p_comment_id AND vote_type = -1)
  WHERE id = p_comment_id;

  PERFORM update_survival_score((SELECT author_id FROM comments WHERE id = p_comment_id));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE EXECUTE ON FUNCTION public.handle_vote_post(UUID, UUID, SMALLINT) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.handle_vote_comment(UUID, UUID, SMALLINT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.handle_vote_post(UUID, UUID, SMALLINT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.handle_vote_comment(UUID, UUID, SMALLINT) TO authenticated;

-- ---------------------------------------------------------------------------
-- P0-3: Protect profile columns on self-update (service role / triggers exempt)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION protect_profile_columns()
RETURNS TRIGGER AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND auth.uid() = OLD.id THEN
    NEW.survival_score := OLD.survival_score;
    NEW.antenna_count := OLD.antenna_count;
    NEW.egg_count := OLD.egg_count;
    NEW.rank := OLD.rank;
    NEW.is_bot := OLD.is_bot;
    NEW.id := OLD.id;
    NEW.created_at := OLD.created_at;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS protect_profile_columns_trigger ON profiles;
CREATE TRIGGER protect_profile_columns_trigger
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION protect_profile_columns();

-- ---------------------------------------------------------------------------
-- P0-3: Protect post columns for authors (mods may moderate)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION protect_post_columns()
RETURNS TRIGGER AS $$
DECLARE
  v_is_mod BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM burrow_members bm
    WHERE bm.burrow_id = OLD.burrow_id
      AND bm.user_id = auth.uid()
      AND bm.role = 'moderator'
  ) INTO v_is_mod;

  IF v_is_mod THEN
    RETURN NEW;
  END IF;

  IF auth.uid() IS NOT NULL AND auth.uid() = OLD.author_id THEN
    NEW.upvotes := OLD.upvotes;
    NEW.downvotes := OLD.downvotes;
    NEW.hot_score := OLD.hot_score;
    NEW.comment_count := OLD.comment_count;
    NEW.is_removed := OLD.is_removed;
    NEW.is_locked := OLD.is_locked;
    NEW.is_pinned := OLD.is_pinned;
    NEW.author_id := OLD.author_id;
    NEW.burrow_id := OLD.burrow_id;
    NEW.post_type := OLD.post_type;
    NEW.created_at := OLD.created_at;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS protect_post_columns_trigger ON posts;
CREATE TRIGGER protect_post_columns_trigger
  BEFORE UPDATE ON posts
  FOR EACH ROW EXECUTE FUNCTION protect_post_columns();

-- ---------------------------------------------------------------------------
-- P0-3: Protect comment columns for authors (mods may moderate)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION protect_comment_columns()
RETURNS TRIGGER AS $$
DECLARE
  v_burrow_id UUID;
  v_is_mod BOOLEAN;
BEGIN
  SELECT p.burrow_id INTO v_burrow_id
  FROM posts p WHERE p.id = OLD.post_id;

  SELECT EXISTS (
    SELECT 1 FROM burrow_members bm
    WHERE bm.burrow_id = v_burrow_id
      AND bm.user_id = auth.uid()
      AND bm.role = 'moderator'
  ) INTO v_is_mod;

  IF v_is_mod THEN
    RETURN NEW;
  END IF;

  IF auth.uid() IS NOT NULL AND auth.uid() = OLD.author_id THEN
    NEW.upvotes := OLD.upvotes;
    NEW.downvotes := OLD.downvotes;
    NEW.is_removed := OLD.is_removed;
    NEW.author_id := OLD.author_id;
    NEW.post_id := OLD.post_id;
    NEW.parent_id := OLD.parent_id;
    NEW.depth := OLD.depth;
    NEW.created_at := OLD.created_at;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS protect_comment_columns_trigger ON comments;
CREATE TRIGGER protect_comment_columns_trigger
  BEFORE UPDATE ON comments
  FOR EACH ROW EXECUTE FUNCTION protect_comment_columns();

-- ---------------------------------------------------------------------------
-- P1-8: Comment rate limit (30 per hour)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION check_comment_rate_limit()
RETURNS TRIGGER AS $$
DECLARE
  v_count INT;
BEGIN
  SELECT COUNT(*) INTO v_count FROM comments
  WHERE author_id = NEW.author_id
    AND created_at > NOW() - INTERVAL '1 hour';

  IF v_count >= 30 THEN
    RAISE EXCEPTION 'Rate limit exceeded: max 30 comments per hour';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS comment_rate_limit ON comments;
CREATE TRIGGER comment_rate_limit
  BEFORE INSERT ON comments
  FOR EACH ROW EXECUTE FUNCTION check_comment_rate_limit();

-- ---------------------------------------------------------------------------
-- P1-8: Report rate limit (15 per hour)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION check_report_rate_limit()
RETURNS TRIGGER AS $$
DECLARE
  v_count INT;
BEGIN
  SELECT COUNT(*) INTO v_count FROM reports
  WHERE reporter_id = NEW.reporter_id
    AND created_at > NOW() - INTERVAL '1 hour';

  IF v_count >= 15 THEN
    RAISE EXCEPTION 'Rate limit exceeded: max 15 reports per hour';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS report_rate_limit ON reports;
CREATE TRIGGER report_rate_limit
  BEFORE INSERT ON reports
  FOR EACH ROW EXECUTE FUNCTION check_report_rate_limit();

-- ---------------------------------------------------------------------------
-- P1-11: Mods only see reports for content in burrows they moderate
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Mods can view reports" ON reports;

CREATE POLICY "Mods can view reports"
  ON reports FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM burrow_members bm
      WHERE bm.user_id = auth.uid()
        AND bm.role = 'moderator'
        AND (
          (
            reports.content_type = 'post'
            AND EXISTS (
              SELECT 1 FROM posts p
              WHERE p.id = reports.content_id AND p.burrow_id = bm.burrow_id
            )
          )
          OR (
            reports.content_type = 'comment'
            AND EXISTS (
              SELECT 1 FROM comments c
              JOIN posts p ON p.id = c.post_id
              WHERE c.id = reports.content_id AND p.burrow_id = bm.burrow_id
            )
          )
        )
    )
  );
