DROP POLICY "Authenticated users can search profiles" ON public.profiles;
ALTER POLICY "Users can view their own profile" ON public.profiles TO authenticated USING ((select auth.uid()) = user_id);

CREATE FUNCTION public.search_profile_directory(search_text text DEFAULT NULL, profile_ids uuid[] DEFAULT NULL, excluded_user_id uuid DEFAULT NULL, result_limit integer DEFAULT 50)
RETURNS TABLE (user_id uuid, display_name text, avatar_url text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF (select auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
    SELECT p.user_id, p.display_name, p.avatar_url
    FROM public.profiles p
    WHERE (search_text IS NULL OR p.display_name ILIKE '%' || left(search_text, 200) || '%')
      AND (profile_ids IS NULL OR p.user_id = ANY(profile_ids))
      AND (excluded_user_id IS NULL OR p.user_id <> excluded_user_id)
    ORDER BY p.display_name ASC NULLS LAST, p.user_id ASC
    LIMIT least(greatest(coalesce(result_limit, 50), 1), 200);
END;
$$;
REVOKE ALL ON FUNCTION public.search_profile_directory(text, uuid[], uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.search_profile_directory(text, uuid[], uuid, integer) TO authenticated;
COMMENT ON FUNCTION public.search_profile_directory(text, uuid[], uuid, integer) IS 'Signed-in name lookup returning only public chat identity fields; never phone or health data.';

CREATE FUNCTION public.count_registered_profiles()
RETURNS bigint LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF (select auth.uid()) IS NULL OR NOT public.has_role((select auth.uid()), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501';
  END IF;
  RETURN (SELECT count(*) FROM public.profiles);
END;
$$;
REVOKE ALL ON FUNCTION public.count_registered_profiles() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.count_registered_profiles() TO authenticated;
