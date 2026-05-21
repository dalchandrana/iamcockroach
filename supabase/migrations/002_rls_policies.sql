-- Row Level Security policies

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE burrows ENABLE ROW LEVEL SECURITY;
ALTER TABLE burrow_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE comment_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE poll_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE burrow_flairs ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "Profiles are viewable by everyone"
  ON profiles FOR SELECT USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Auth admin can insert profiles on signup"
  ON profiles FOR INSERT
  TO supabase_auth_admin
  WITH CHECK (true);

-- Burrows
CREATE POLICY "Burrows are viewable by everyone"
  ON burrows FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create burrows"
  ON burrows FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Burrow creators can update burrows"
  ON burrows FOR UPDATE USING (auth.uid() = created_by);

-- Burrow members
CREATE POLICY "Burrow members are viewable by everyone"
  ON burrow_members FOR SELECT USING (true);

CREATE POLICY "Users can join burrows"
  ON burrow_members FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave burrows"
  ON burrow_members FOR DELETE USING (auth.uid() = user_id);

-- Posts
CREATE POLICY "Posts are viewable when not removed"
  ON posts FOR SELECT USING (is_removed = FALSE OR auth.uid() = author_id);

CREATE POLICY "Authenticated users can create posts"
  ON posts FOR INSERT WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Authors can update own posts"
  ON posts FOR UPDATE USING (auth.uid() = author_id);

-- Mods can moderate posts in their burrows
CREATE POLICY "Mods can moderate posts"
  ON posts FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM burrow_members bm
      WHERE bm.burrow_id = posts.burrow_id
        AND bm.user_id = auth.uid()
        AND bm.role = 'moderator'
    )
  );

-- Comments
CREATE POLICY "Comments are viewable when not removed"
  ON comments FOR SELECT USING (is_removed = FALSE OR auth.uid() = author_id);

CREATE POLICY "Authenticated users can create comments"
  ON comments FOR INSERT WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Authors can update own comments"
  ON comments FOR UPDATE USING (auth.uid() = author_id);

CREATE POLICY "Mods can moderate comments"
  ON comments FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM posts p
      JOIN burrow_members bm ON bm.burrow_id = p.burrow_id
      WHERE p.id = comments.post_id
        AND bm.user_id = auth.uid()
        AND bm.role = 'moderator'
    )
  );

-- Post votes
CREATE POLICY "Users can view own post votes"
  ON post_votes FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own post votes"
  ON post_votes FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own post votes"
  ON post_votes FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own post votes"
  ON post_votes FOR DELETE USING (auth.uid() = user_id);

-- Comment votes
CREATE POLICY "Users can view own comment votes"
  ON comment_votes FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own comment votes"
  ON comment_votes FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own comment votes"
  ON comment_votes FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own comment votes"
  ON comment_votes FOR DELETE USING (auth.uid() = user_id);

-- Saved posts
CREATE POLICY "Users can view own saved posts"
  ON saved_posts FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can save posts"
  ON saved_posts FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unsave posts"
  ON saved_posts FOR DELETE USING (auth.uid() = user_id);

-- Notifications
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE USING (auth.uid() = user_id);

-- Reports
CREATE POLICY "Authenticated users can submit reports"
  ON reports FOR INSERT WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Mods can view reports"
  ON reports FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM burrow_members bm
      WHERE bm.user_id = auth.uid() AND bm.role = 'moderator'
    )
  );

-- Polls
CREATE POLICY "Polls are viewable by everyone"
  ON polls FOR SELECT USING (true);

CREATE POLICY "Post authors can create polls"
  ON polls FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM posts p WHERE p.id = post_id AND p.author_id = auth.uid())
  );

-- Poll votes
CREATE POLICY "Users can view own poll votes"
  ON poll_votes FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can vote on polls"
  ON poll_votes FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Burrow flairs
CREATE POLICY "Flairs are viewable by everyone"
  ON burrow_flairs FOR SELECT USING (true);

CREATE POLICY "Mods can manage flairs"
  ON burrow_flairs FOR ALL USING (
    EXISTS (
      SELECT 1 FROM burrow_members bm
      WHERE bm.burrow_id = burrow_flairs.burrow_id
        AND bm.user_id = auth.uid()
        AND bm.role = 'moderator'
    )
  );

-- Storage bucket policies (run in Supabase dashboard or separate migration)
-- post-images bucket: authenticated upload, public read
