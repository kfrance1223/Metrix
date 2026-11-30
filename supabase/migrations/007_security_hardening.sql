-- supabase/migrations/007_security_hardening.sql
-- Pre-launch security + performance hardening.
--
-- 1. accept_recommendation: was SECURITY DEFINER and trusted a caller-supplied
--    p_user_id, so any authenticated user could call it via PostgREST RPC with
--    another user's id. It now runs as the caller (RLS applies), derives the
--    user from auth.uid(), pins search_path, and is not callable by anon.
-- 2. RLS policies: entries and recommendations now also verify that the
--    referenced submetric belongs to the caller. All policies are scoped to
--    the authenticated role and use (select auth.uid()) so it's evaluated once
--    per query instead of once per row.
-- 3. user_id foreign keys cascade on auth.users delete, so deleting an account
--    removes its data instead of failing.
-- 4. Missing index on submetric_entries.user_id (used by RLS on every read).

-- ---------------------------------------------------------------------------
-- 1. accept_recommendation
-- ---------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.accept_recommendation(UUID, UUID);

CREATE FUNCTION public.accept_recommendation(p_recommendation_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_submetric_id UUID;
  v_target NUMERIC;
BEGIN
  -- RLS already limits this to the caller's rows; the explicit user check is
  -- defense in depth.
  SELECT submetric_id, recommended_target
    INTO v_submetric_id, v_target
    FROM public.target_recommendations
   WHERE id = p_recommendation_id
     AND user_id = (SELECT auth.uid())
     AND status = 'pending'
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Recommendation not found or not pending';
  END IF;

  IF v_submetric_id IS NOT NULL THEN
    UPDATE public.submetrics
       SET target_value = v_target
     WHERE id = v_submetric_id;

    -- Zero rows means the submetric is gone or not owned by the caller (RLS).
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Submetric not found';
    END IF;
  END IF;

  UPDATE public.target_recommendations
     SET status = 'accepted'
   WHERE id = p_recommendation_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.accept_recommendation(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_recommendation(UUID) TO authenticated;

-- ---------------------------------------------------------------------------
-- 2. RLS policies
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "user owns metrics" ON public.metrics;
CREATE POLICY "user owns metrics" ON public.metrics
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "user owns submetrics" ON public.submetrics;
CREATE POLICY "user owns submetrics" ON public.submetrics
  FOR ALL TO authenticated
  USING (
    metric_id IN (SELECT id FROM public.metrics WHERE user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    metric_id IN (SELECT id FROM public.metrics WHERE user_id = (SELECT auth.uid()))
  );

DROP POLICY IF EXISTS "user owns entries" ON public.submetric_entries;
CREATE POLICY "user owns entries" ON public.submetric_entries
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND submetric_id IN (
      SELECT s.id
        FROM public.submetrics s
        JOIN public.metrics m ON m.id = s.metric_id
       WHERE m.user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "user owns profile" ON public.user_profiles;
CREATE POLICY "user owns profile" ON public.user_profiles
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "user owns recommendations" ON public.target_recommendations;
CREATE POLICY "user owns recommendations" ON public.target_recommendations
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND (
      submetric_id IS NULL  -- "suggest creating a new submetric" recommendations
      OR submetric_id IN (
        SELECT s.id
          FROM public.submetrics s
          JOIN public.metrics m ON m.id = s.metric_id
         WHERE m.user_id = (SELECT auth.uid())
      )
    )
  );

-- ---------------------------------------------------------------------------
-- 3. Cascade user deletes
-- ---------------------------------------------------------------------------
ALTER TABLE public.metrics
  DROP CONSTRAINT metrics_user_id_fkey,
  ADD CONSTRAINT metrics_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.submetric_entries
  DROP CONSTRAINT submetric_entries_user_id_fkey,
  ADD CONSTRAINT submetric_entries_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.user_profiles
  DROP CONSTRAINT user_profiles_user_id_fkey,
  ADD CONSTRAINT user_profiles_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.target_recommendations
  DROP CONSTRAINT target_recommendations_user_id_fkey,
  ADD CONSTRAINT target_recommendations_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- ---------------------------------------------------------------------------
-- 4. Indexes
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_entries_user_id ON public.submetric_entries(user_id);

-- update_updated_at() also lacks a pinned search_path (Security Advisor lint).
ALTER FUNCTION public.update_updated_at() SET search_path = '';
