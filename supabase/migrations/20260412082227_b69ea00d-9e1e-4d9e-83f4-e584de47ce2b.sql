
CREATE TABLE public.food_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id TEXT NOT NULL,
  food_name TEXT NOT NULL,
  calories INTEGER NOT NULL DEFAULT 0,
  protein_g NUMERIC NOT NULL DEFAULT 0,
  carbs_g NUMERIC NOT NULL DEFAULT 0,
  fat_g NUMERIC NOT NULL DEFAULT 0,
  confidence TEXT NOT NULL DEFAULT 'medium',
  notes TEXT,
  image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.food_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view food logs by session"
  ON public.food_logs FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert food logs"
  ON public.food_logs FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can delete their session logs"
  ON public.food_logs FOR DELETE
  USING (true);

CREATE INDEX idx_food_logs_session ON public.food_logs(session_id);
CREATE INDEX idx_food_logs_created ON public.food_logs(created_at);
