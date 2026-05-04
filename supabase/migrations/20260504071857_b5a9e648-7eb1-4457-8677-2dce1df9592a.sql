
-- ============ ROLES ============
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "Users view their own roles" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage roles" ON public.user_roles
  FOR ALL USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ CONVERSATIONS ============
CREATE TABLE public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL CHECK (type IN ('direct','group','community')),
  name text,
  image_url text,
  is_pinned boolean NOT NULL DEFAULT false,
  created_by uuid,
  last_message_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.conversation_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  is_admin boolean NOT NULL DEFAULT false,
  last_read_at timestamptz NOT NULL DEFAULT now(),
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (conversation_id, user_id)
);
ALTER TABLE public.conversation_members ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_members_user ON public.conversation_members(user_id);
CREATE INDEX idx_members_conv ON public.conversation_members(conversation_id);

-- Security definer to avoid recursive RLS between conversations/members
CREATE OR REPLACE FUNCTION public.is_conversation_member(_conv uuid, _user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.conversation_members WHERE conversation_id = _conv AND user_id = _user)
$$;

CREATE POLICY "Members view their conversations" ON public.conversations
  FOR SELECT USING (public.is_conversation_member(id, auth.uid()));
CREATE POLICY "Authenticated users create conversations" ON public.conversations
  FOR INSERT WITH CHECK (auth.uid() = created_by AND type IN ('direct','group'));
CREATE POLICY "Admins manage all conversations" ON public.conversations
  FOR ALL USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE POLICY "Members view membership of their convs" ON public.conversation_members
  FOR SELECT USING (public.is_conversation_member(conversation_id, auth.uid()));
CREATE POLICY "Users add themselves to a conversation" ON public.conversation_members
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users leave conversations" ON public.conversation_members
  FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Users update own membership" ON public.conversation_members
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins manage members" ON public.conversation_members
  FOR ALL USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

-- ============ MESSAGES ============
CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL,
  type text NOT NULL DEFAULT 'text' CHECK (type IN ('text','image','meal_card','announcement','system')),
  content text,
  media_url text,
  meal_data jsonb,
  reply_to_id uuid REFERENCES public.messages(id) ON DELETE SET NULL,
  is_pinned boolean NOT NULL DEFAULT false,
  is_filtered boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_messages_conv ON public.messages(conversation_id, created_at DESC);

CREATE POLICY "Members view messages" ON public.messages
  FOR SELECT USING (public.is_conversation_member(conversation_id, auth.uid()));
CREATE POLICY "Members send messages" ON public.messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id
    AND public.is_conversation_member(conversation_id, auth.uid())
    AND (type <> 'announcement' OR public.has_role(auth.uid(),'admin'))
    AND (type <> 'system' OR public.has_role(auth.uid(),'admin'))
  );
CREATE POLICY "Senders delete own messages" ON public.messages
  FOR DELETE USING (auth.uid() = sender_id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins update messages (pin)" ON public.messages
  FOR UPDATE USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

-- Update conversations.last_message_at
CREATE OR REPLACE FUNCTION public.bump_conversation_last_message()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.conversations SET last_message_at = NEW.created_at WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_bump_last_message AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.bump_conversation_last_message();

-- ============ REACTIONS / READS / REPORTS ============
CREATE TABLE public.message_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  emoji text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (message_id, user_id, emoji)
);
ALTER TABLE public.message_reactions ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.message_in_my_conv(_msg uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.messages m
    JOIN public.conversation_members cm ON cm.conversation_id = m.conversation_id
    WHERE m.id = _msg AND cm.user_id = auth.uid()
  )
$$;

CREATE POLICY "Members view reactions" ON public.message_reactions
  FOR SELECT USING (public.message_in_my_conv(message_id));
CREATE POLICY "Members add own reactions" ON public.message_reactions
  FOR INSERT WITH CHECK (auth.uid() = user_id AND public.message_in_my_conv(message_id));
CREATE POLICY "Users delete own reactions" ON public.message_reactions
  FOR DELETE USING (auth.uid() = user_id);

CREATE TABLE public.message_reads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  read_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (message_id, user_id)
);
ALTER TABLE public.message_reads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members view reads" ON public.message_reads
  FOR SELECT USING (public.message_in_my_conv(message_id));
CREATE POLICY "Users mark own reads" ON public.message_reads
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.message_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.message_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users create reports" ON public.message_reports
  FOR INSERT WITH CHECK (auth.uid() = reporter_id);
CREATE POLICY "Reporters view own reports" ON public.message_reports
  FOR SELECT USING (auth.uid() = reporter_id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins manage reports" ON public.message_reports
  FOR UPDATE USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

-- ============ COMMUNITY SETTINGS (singleton) ============
CREATE TABLE public.community_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id = true),
  conversation_id uuid REFERENCES public.conversations(id) ON DELETE SET NULL
);
ALTER TABLE public.community_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads community settings" ON public.community_settings
  FOR SELECT USING (true);
CREATE POLICY "Admins update community settings" ON public.community_settings
  FOR ALL USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

-- Seed Community conversation
INSERT INTO public.conversations (type, name, is_pinned)
VALUES ('community', 'DaveSnap Community 🇨🇲🔥', true);

INSERT INTO public.community_settings (id, conversation_id)
SELECT true, id FROM public.conversations WHERE type = 'community' LIMIT 1;

-- ============ AUTO-JOIN ON SIGNUP ============
CREATE OR REPLACE FUNCTION public.auto_join_community()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  comm_id uuid;
  display text;
BEGIN
  SELECT conversation_id INTO comm_id FROM public.community_settings WHERE id = true;
  IF comm_id IS NULL THEN RETURN NEW; END IF;

  INSERT INTO public.conversation_members (conversation_id, user_id)
  VALUES (comm_id, NEW.id)
  ON CONFLICT DO NOTHING;

  display := COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', 'Un nouveau Snapper');

  INSERT INTO public.messages (conversation_id, sender_id, type, content)
  VALUES (comm_id, NEW.id, 'system', '👋 ' || display || ' a rejoint la communauté DaveSnap !');

  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_join_community
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.auto_join_community();

-- Backfill existing users into community
DO $$
DECLARE comm_id uuid;
BEGIN
  SELECT conversation_id INTO comm_id FROM public.community_settings WHERE id = true;
  IF comm_id IS NOT NULL THEN
    INSERT INTO public.conversation_members (conversation_id, user_id)
    SELECT comm_id, id FROM auth.users
    ON CONFLICT DO NOTHING;
  END IF;
END $$;

-- ============ PROFILE NAME SEARCH ============
-- Allow authenticated users to search other profiles by display_name
CREATE POLICY "Authenticated users can search profiles" ON public.profiles
  FOR SELECT TO authenticated USING (true);

-- ============ STORAGE: chat-media ============
INSERT INTO storage.buckets (id, name, public) VALUES ('chat-media','chat-media', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Chat media public read" ON storage.objects
  FOR SELECT USING (bucket_id = 'chat-media');
CREATE POLICY "Users upload to own chat folder" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'chat-media' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users delete own chat media" ON storage.objects
  FOR DELETE USING (bucket_id = 'chat-media' AND auth.uid()::text = (storage.foldername(name))[1]);

-- ============ REALTIME ============
ALTER TABLE public.messages REPLICA IDENTITY FULL;
ALTER TABLE public.message_reactions REPLICA IDENTITY FULL;
ALTER TABLE public.message_reads REPLICA IDENTITY FULL;
ALTER TABLE public.conversation_members REPLICA IDENTITY FULL;
ALTER TABLE public.conversations REPLICA IDENTITY FULL;

ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.message_reactions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.message_reads;
ALTER PUBLICATION supabase_realtime ADD TABLE public.conversation_members;
ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;

-- ============ EXTENSIONS for cron ============
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;
