import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { searchProfileDirectory } from "@/lib/profileDirectory";

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  type: "text" | "image" | "meal_card" | "announcement" | "system";
  content: string | null;
  media_url: string | null;
  meal_data: any;
  reply_to_id: string | null;
  is_pinned: boolean;
  is_filtered: boolean;
  created_at: string;
  sender?: { display_name: string | null; avatar_url: string | null };
  reactions?: { emoji: string; user_id: string }[];
  read_by?: string[];
}

export function useMessages(conversationId: string | null) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [members, setMembers] = useState<Record<string, { display_name: string | null; avatar_url: string | null }>>({});
  const loadedRef = useRef(false);

  const loadMembers = async (msgs: ChatMessage[]) => {
    const ids = Array.from(new Set(msgs.map(m => m.sender_id)));
    if (!ids.length) return {};
    const data = await searchProfileDirectory({ ids, limit: 200 });
    const map: Record<string, any> = {};
    data?.forEach(p => { map[p.user_id] = { display_name: p.display_name, avatar_url: p.avatar_url }; });
    return map;
  };

  const enrich = async (raw: any[]): Promise<ChatMessage[]> => {
    if (!raw.length) return [];
    const ids = raw.map(m => m.id);
    const [{ data: rxs }, { data: reads }] = await Promise.all([
      supabase.from("message_reactions").select("message_id, emoji, user_id").in("message_id", ids),
      supabase.from("message_reads").select("message_id, user_id").in("message_id", ids),
    ]);
    return raw.map(m => ({
      ...m,
      reactions: rxs?.filter(r => r.message_id === m.id).map(r => ({ emoji: r.emoji, user_id: r.user_id })) ?? [],
      read_by: reads?.filter(r => r.message_id === m.id).map(r => r.user_id) ?? [],
    }));
  };

  const load = async () => {
    if (!conversationId || !user) { setMessages([]); setLoading(false); return; }
    const { data } = await supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true })
      .limit(200);

    const enriched = await enrich(data ?? []);
    const memberMap = await loadMembers(enriched);
    setMembers(memberMap);
    setMessages(enriched.map(m => ({ ...m, sender: memberMap[m.sender_id] })));
    setLoading(false);
    loadedRef.current = true;

    // Mark as read
    await supabase.from("conversation_members")
      .update({ last_read_at: new Date().toISOString() })
      .eq("conversation_id", conversationId)
      .eq("user_id", user.id);

    // Insert read receipts for new ones
    const unreadIds = (data ?? []).filter(m => m.sender_id !== user.id).map(m => m.id);
    if (unreadIds.length) {
      await supabase.from("message_reads").upsert(
        unreadIds.map(id => ({ message_id: id, user_id: user.id })),
        { onConflict: "message_id,user_id", ignoreDuplicates: true }
      );
    }
  };

  useEffect(() => {
    setLoading(true);
    load();
    if (!conversationId || !user) return;

    const channel = supabase
      .channel("conv-" + conversationId + "-" + Math.random().toString(36).slice(2, 8))
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
        async (payload) => {
          const newMsg: any = payload.new;
          const enriched = (await enrich([newMsg]))[0];
          let memberMap = members;
          if (!memberMap[newMsg.sender_id]) {
            memberMap = { ...memberMap, ...(await loadMembers([newMsg])) };
            setMembers(memberMap);
          }
          setMessages(prev => prev.some(m => m.id === enriched.id) ? prev : [...prev, { ...enriched, sender: memberMap[newMsg.sender_id] }]);
          if (newMsg.sender_id !== user.id) {
            await supabase.from("message_reads").upsert(
              [{ message_id: newMsg.id, user_id: user.id }],
              { onConflict: "message_id,user_id", ignoreDuplicates: true }
            );
            await supabase.from("conversation_members")
              .update({ last_read_at: new Date().toISOString() })
              .eq("conversation_id", conversationId).eq("user_id", user.id);
          }
        })
      .on("postgres_changes", { event: "*", schema: "public", table: "message_reactions" }, () => load())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "message_reads" }, (payload: any) => {
        setMessages(prev => prev.map(m => m.id === payload.new.message_id
          ? { ...m, read_by: Array.from(new Set([...(m.read_by ?? []), payload.new.user_id])) }
          : m));
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId, user?.id]);

  return { messages, loading, members, reload: load };
}
