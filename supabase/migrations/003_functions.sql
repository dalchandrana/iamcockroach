-- Database functions and triggers

-- Calculate hot score
CREATE OR REPLACE FUNCTION calculate_hot_score(p_upvotes INT, p_downvotes INT, p_created_at TIMESTAMPTZ)
RETURNS NUMERIC AS $$
DECLARE
  hours_elapsed NUMERIC;
  net_score NUMERIC;
BEGIN
  hours_elapsed := EXTRACT(EPOCH FROM (NOW() - p_created_at)) / 3600.0;
  net_score := (p_upvotes - p_downvotes)::NUMERIC;
  IF net_score <= 0 THEN
    RETURN net_score / POWER(hours_elapsed + 2, 1.8);
  END IF;
  RETURN net_score / POWER(hours_elapsed + 2, 1.8);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Recalculate post hot score
CREATE OR REPLACE FUNCTION recalculate_post_hot_score(p_post_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE posts SET hot_score = calculate_hot_score(upvotes, downvotes, created_at)
  WHERE id = p_post_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Handle post vote
CREATE OR REPLACE FUNCTION handle_vote_post(
  p_post_id UUID,
  p_user_id UUID,
  p_vote_type SMALLINT
)
RETURNS VOID AS $$
DECLARE
  v_existing SMALLINT;
  v_author_id UUID;
BEGIN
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Handle comment vote
CREATE OR REPLACE FUNCTION handle_vote_comment(
  p_comment_id UUID,
  p_user_id UUID,
  p_vote_type SMALLINT
)
RETURNS VOID AS $$
DECLARE
  v_existing SMALLINT;
  v_author_id UUID;
BEGIN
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Increment comment count on post
CREATE OR REPLACE FUNCTION increment_comment_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE posts SET comment_count = comment_count + 1 WHERE id = NEW.post_id;
  UPDATE profiles SET egg_count = egg_count + 1 WHERE id = NEW.author_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_comment_insert
  AFTER INSERT ON comments
  FOR EACH ROW EXECUTE FUNCTION increment_comment_count();

-- Increment antenna count on post insert
CREATE OR REPLACE FUNCTION increment_antenna_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE profiles SET antenna_count = antenna_count + 1 WHERE id = NEW.author_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_post_insert
  AFTER INSERT ON posts
  FOR EACH ROW EXECUTE FUNCTION increment_antenna_count();

-- Update survival score from votes received
CREATE OR REPLACE FUNCTION update_survival_score(p_user_id UUID)
RETURNS VOID AS $$
DECLARE
  v_post_score INT;
  v_comment_score INT;
  v_total INT;
  v_rank TEXT;
BEGIN
  IF p_user_id IS NULL THEN RETURN; END IF;

  SELECT COALESCE(SUM(score), 0) INTO v_post_score
  FROM posts WHERE author_id = p_user_id AND is_removed = FALSE;

  SELECT COALESCE(SUM(score), 0) INTO v_comment_score
  FROM comments WHERE author_id = p_user_id AND is_removed = FALSE;

  v_total := v_post_score + v_comment_score;

  v_rank := CASE
    WHEN v_total >= 10000 THEN 'Immortal'
    WHEN v_total >= 5000 THEN 'Elder Roach'
    WHEN v_total >= 1000 THEN 'Adult'
    WHEN v_total >= 100 THEN 'Nymph'
    ELSE 'Larva'
  END;

  UPDATE profiles SET survival_score = v_total, rank = v_rank WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Rate limit: max 10 posts per hour
CREATE OR REPLACE FUNCTION check_post_rate_limit()
RETURNS TRIGGER AS $$
DECLARE
  v_count INT;
BEGIN
  SELECT COUNT(*) INTO v_count FROM posts
  WHERE author_id = NEW.author_id
    AND created_at > NOW() - INTERVAL '1 hour';

  IF v_count >= 10 THEN
    RAISE EXCEPTION 'Rate limit exceeded: max 10 posts per hour';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER post_rate_limit
  BEFORE INSERT ON posts
  FOR EACH ROW EXECUTE FUNCTION check_post_rate_limit();

-- Set comment depth
CREATE OR REPLACE FUNCTION set_comment_depth()
RETURNS TRIGGER AS $$
DECLARE
  v_parent_depth INT;
BEGIN
  IF NEW.parent_id IS NULL THEN
    NEW.depth := 0;
  ELSE
    SELECT depth INTO v_parent_depth FROM comments WHERE id = NEW.parent_id;
    IF v_parent_depth >= 6 THEN
      RAISE EXCEPTION 'Maximum comment depth exceeded';
    END IF;
    NEW.depth := v_parent_depth + 1;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER comment_depth_trigger
  BEFORE INSERT ON comments
  FOR EACH ROW EXECUTE FUNCTION set_comment_depth();

-- Join burrow: increment member count
CREATE OR REPLACE FUNCTION on_burrow_join()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE burrows SET member_count = member_count + 1 WHERE id = NEW.burrow_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER burrow_member_join
  AFTER INSERT ON burrow_members
  FOR EACH ROW EXECUTE FUNCTION on_burrow_join();

CREATE OR REPLACE FUNCTION on_burrow_leave()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE burrows SET member_count = GREATEST(0, member_count - 1) WHERE id = OLD.burrow_id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER burrow_member_leave
  AFTER DELETE ON burrow_members
  FOR EACH ROW EXECUTE FUNCTION on_burrow_leave();

-- Notify on reply
CREATE OR REPLACE FUNCTION notify_on_comment()
RETURNS TRIGGER AS $$
DECLARE
  v_post_author UUID;
  v_parent_author UUID;
  v_post_id UUID;
BEGIN
  SELECT author_id, id INTO v_post_author, v_post_id FROM posts WHERE id = NEW.post_id;

  IF NEW.parent_id IS NULL AND v_post_author IS NOT NULL AND v_post_author != NEW.author_id THEN
    INSERT INTO notifications (user_id, type, reference_id, message)
    VALUES (v_post_author, 'reply', NEW.id, 'Someone replied to your post');
  ELSIF NEW.parent_id IS NOT NULL THEN
    SELECT author_id INTO v_parent_author FROM comments WHERE id = NEW.parent_id;
    IF v_parent_author IS NOT NULL AND v_parent_author != NEW.author_id THEN
      INSERT INTO notifications (user_id, type, reference_id, message)
      VALUES (v_parent_author, 'reply', NEW.id, 'Someone replied to your comment');
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER comment_notify
  AFTER INSERT ON comments
  FOR EACH ROW EXECUTE FUNCTION notify_on_comment();

-- Initial hot score on post insert
CREATE OR REPLACE FUNCTION set_initial_hot_score()
RETURNS TRIGGER AS $$
BEGIN
  NEW.hot_score := calculate_hot_score(0, 0, NEW.created_at);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER post_hot_score_init
  BEFORE INSERT ON posts
  FOR EACH ROW EXECUTE FUNCTION set_initial_hot_score();

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE comments;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
