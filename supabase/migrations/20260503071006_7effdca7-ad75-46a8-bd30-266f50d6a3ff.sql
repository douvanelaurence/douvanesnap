CREATE TABLE public.chatbot_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  conversation_id UUID NOT NULL DEFAULT gen_random_uuid(),
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.chatbot_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own chatbot messages"
ON public.chatbot_messages FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own chatbot messages"
ON public.chatbot_messages FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own chatbot messages"
ON public.chatbot_messages FOR DELETE
USING (auth.uid() = user_id);

CREATE INDEX idx_chatbot_messages_user_created ON public.chatbot_messages(user_id, created_at DESC);