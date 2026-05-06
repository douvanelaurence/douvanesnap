-- Weight logs table
CREATE TABLE public.weight_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  weight_kg numeric NOT NULL,
  logged_date date NOT NULL DEFAULT CURRENT_DATE,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.weight_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own weight logs" ON public.weight_logs
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own weight logs" ON public.weight_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own weight logs" ON public.weight_logs
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users delete own weight logs" ON public.weight_logs
  FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX idx_weight_logs_user_date ON public.weight_logs(user_id, logged_date DESC);

-- Add bot column to chatbot_messages to separate DaveBot vs Nutritionist chats
ALTER TABLE public.chatbot_messages
  ADD COLUMN bot text NOT NULL DEFAULT 'davebot';

CREATE INDEX idx_chatbot_messages_user_bot ON public.chatbot_messages(user_id, bot, created_at);