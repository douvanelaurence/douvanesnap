import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface ConversationListItem {
  id: string;
  type: "direct" | "group" | "community";
  name: string | null;
  image_url: string | null;
  is_pinned: boolean;
  last_message_at: string;
  last_message_preview: string | null;
  unread_count: number;
  other_user_name?: string | null;
  other_user_avatar?: string | null;
}

export function useConversations() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<ConversationListItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user) { setConversations([]); setLoading(false); return; }

    const { data: memberships } = await supabase
      .from("conversation_members")
      .select("conversation_id, last_read_at, conversations(id, type, name, image_url, is_pinned, last_message_at)")
      .eq("user_id", user.id);

    if (!memberships) { setConversations([]); setLoading(false); return; }

    const items: ConversationListItem[] = [];
    for (const m of memberships) {
      const c: any = (m as any).conversations;
      if (!c) continue;

      // Last message preview
      const { data: lastMsg } = await supabase
        .from("messages")
        .select("content, type, sender_id, created_at")
        .eq("conversation_id", c.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      // Unread count (messages newer than last_read_at, not from self)
      const { count: unread } = await supabase
        .from("messages")
        .select("*", { count: "exact", head: true })
        .eq("conversation_id", c.id)
        .gt("created_at", (m as any).last_read_at)
        .neq("sender_id", user.id);

      let other_user_name: string | null = null;
      let other_user_avatar: string | null = null;
      if (c.type === "direct") {
        const { data: members } = await supabase
          .from("conversation_members")
          .select("user_id")
          .eq("conversation_id", c.id)
          .neq("user_id", user.id)
          .limit(1);
        const otherId = members?.[0]?.user_id;
        if (otherId) {
          const { data: p } = await supabase
            .from("profiles")
            .select("display_name, avatar_url")
            .eq("user_id", otherId)
            .maybeSingle();
          other_user_name = p?.display_name ?? "Snapper";
          other_user_avatar = p?.avatar_url ?? null;
        }
      }

      const preview = lastMsg
        ? lastMsg.type === "image" ? "📷 Photo"
        : lastMsg.type === "meal_card" ? "🍽️ Repas snappé"
        : lastMsg.type === "announcement" ? "📢 " + (lastMsg.content ?? "")
        : (lastMsg.content ?? "")
        : null;

      items.push({
        id: c.id,
        type: c.type,
        name: c.name,
        image_url: c.image_url,
        is_pinned: c.is_pinned,
        last_message_at: lastMsg?.created_at ?? c.last_message_at,
        last_message_preview: preview,
        unread_count: unread ?? 0,
        other_user_name,
        other_user_avatar,
      });
    }

    items.sort((a, b) => {
      if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
      return new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime();
    });

    setConversations(items);
    setLoading(false);
  };

  useEffect(() => {
    load();
    if (!user) return;

    const channel = supabase
      .channel("conv-list-" + user.id + "-" + Math.random().toString(36).slice(2, 8))
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => load())
      .on("postgres_changes", { event: "*", schema: "public", table: "conversation_members", filter: `user_id=eq.${user.id}` }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const totalUnread = conversations.reduce((s, c) => s + c.unread_count, 0);
  return { conversations, loading, totalUnread, reload: load };
}
