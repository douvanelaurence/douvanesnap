CREATE POLICY "Anyone reads community settings" ON public.community_settings
  FOR SELECT
  TO public
  USING (true);