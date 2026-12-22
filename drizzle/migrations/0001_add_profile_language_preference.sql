ALTER TABLE public.profiles ADD COLUMN language text;
CREATE FUNCTION public.validate_profile_language() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.language IS NOT NULL AND NEW.language NOT IN ('fr', 'en') THEN
    RAISE EXCEPTION 'Language must be fr or en' USING ERRCODE = '22023';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER validate_profile_language BEFORE INSERT OR UPDATE OF language ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.validate_profile_language();