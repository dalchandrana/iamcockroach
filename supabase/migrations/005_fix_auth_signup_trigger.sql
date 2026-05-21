-- Fix: signup 500 when auth trigger cannot insert into profiles
-- Run this in Supabase SQL Editor if signup returns 500

-- Recreate trigger function with search_path + collision-safe username
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_username TEXT;
  v_attempts INT := 0;
BEGIN
  LOOP
    v_username := 'PendingRoach#' || lpad((floor(random() * 10000))::text, 4, '0');
    BEGIN
      INSERT INTO public.profiles (
        id,
        username,
        cockroach_type,
        cockroach_type_emoji,
        onboarding_complete
      )
      VALUES (
        NEW.id,
        v_username,
        'Unassigned',
        '🪳',
        FALSE
      );
      EXIT;
    EXCEPTION
      WHEN unique_violation THEN
        v_attempts := v_attempts + 1;
        IF v_attempts >= 10 THEN
          RAISE EXCEPTION 'Could not generate unique username for new user';
        END IF;
    END;
  END LOOP;
  RETURN NEW;
END;
$$;

-- Permissions required for auth.users trigger (Supabase Auth runs as supabase_auth_admin)
GRANT USAGE ON SCHEMA public TO supabase_auth_admin;

GRANT ALL ON TABLE public.profiles TO supabase_auth_admin;
GRANT ALL ON TABLE public.burrows TO supabase_auth_admin;
GRANT ALL ON TABLE public.burrow_members TO supabase_auth_admin;

GRANT EXECUTE ON FUNCTION public.handle_new_user() TO supabase_auth_admin;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM authenticated, anon, public;

-- RLS: allow auth admin to insert profiles during signup
DROP POLICY IF EXISTS "Auth admin can insert profiles on signup" ON public.profiles;
CREATE POLICY "Auth admin can insert profiles on signup"
  ON public.profiles
  FOR INSERT
  TO supabase_auth_admin
  WITH CHECK (true);

-- Ensure trigger exists (idempotent)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
