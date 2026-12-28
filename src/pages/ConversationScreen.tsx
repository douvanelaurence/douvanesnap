import { localizedErrorText } from "@/lib/localizedErrors";
import { getLocale } from "@/lib/i18n";
import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Send, Image as ImageIcon, Smile, Pin, Flag, Megaphone, Check, CheckCheck, MoreVertical, Utensils, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useMessages, ChatMessage } from "@/hooks/useMessages";
import { useOnlinePresence } from "@/hooks/useOnlinePresence";
import { cleanText } from "@/lib/badWords";
import { toast } from "sonner";
import { searchProfileDirectory } from "@/lib/profileDirectory";

const REACTIONS = ["❤️", "🔥", "😂", "👏", "💪", "🇨🇲"];

const formatTime = (iso: string) => new Date(iso).toLocaleTimeString(getLocale(), { hour: "2-digit", minute: "2-digit" });

const ConversationScreen = () => {
  useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [conv, setConv] = useState<any>(null);
  const [otherUser, setOtherUser] = useState<{ id: string; display_name: string | null; avatar_url: string | null } | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [memberCount, setMemberCount] = useState(0);
  const { messages } = useMessages(id ?? null);
  const online = useOnlinePresence();

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [announceMode, setAnnounceMode] = useState(false);
  const [reactionFor, setReactionFor] = useState<string | null>(null);
  const [showMealPicker, setShowMealPicker] = useState(false);
  const [recentMeals, setRecentMeals] = useState<any[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load conversation meta
  useEffect(() => {
    if (!id || !user) return;
    (async () => {
      const { data: c } = await supabase.from("conversations").select("*").eq("id", id).maybeSingle();
      setConv(c);
      const { count } = await supabase.from("conversation_members").select("*", { count: "exact", head: true }).eq("conversation_id", id);
      setMemberCount(count ?? 0);
      const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle();
      setIsAdmin(!!roles);
      if (c?.type === "direct") {
        const { data: members } = await supabase.from("conversation_members").select("user_id").eq("conversation_id", id).neq("user_id", user.id).limit(1);
        const otherId = members?.[0]?.user_id;
        if (otherId) {
          const [p] = await searchProfileDirectory({ ids: [otherId], limit: 1 });
          if (p) setOtherUser({ id: p.user_id, display_name: p.display_name, avatar_url: p.avatar_url });
        }
      }
    })();
  }, [id, user?.id]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length]);

  const send = async (extra?: Partial<{ type: string; content: string | null; media_url: string | null; meal_data: any }>) => {
    if (!user || !id) return;
    const text = input.trim();
    if (!text && !extra) return;
    setSending(true);
    try {
      const type = extra?.type ?? (announceMode && isAdmin ? "announcement" : "text");
      const { clean, filtered } = cleanText(extra?.content ?? text);
      const payload: any = {
        conversation_id: id,
        sender_id: user.id,
        type,
        content: extra?.media_url && !extra?.content ? null : clean,
        media_url: extra?.media_url ?? null,
        meal_data: extra?.meal_data ?? null,
        is_filtered: filtered,
      };
      const { error } = await supabase.from("messages").insert(payload);
      if (error) throw error;
      setInput("");
      setAnnounceMode(false);
    } catch (e: any) {
      toast.error(localizedErrorText(e.message, "Échec de l'envoi"));
    } finally {
      setSending(false);
    }
  };

  const onPickImage = async (file: File) => {
    if (!user || !id) return;
    setSending(true);
    try {
      const ext = file.name.split(".").pop() ?? "jpg";
      const path = `${user.id}/${id}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("chat-media").upload(path, file, { upsert: false, contentType: file.type });
      if (upErr) throw upErr;
      const { data: { publicUrl } } = supabase.storage.from("chat-media").getPublicUrl(path);
      await send({ type: "image", media_url: publicUrl, content: null });
    } catch (e: any) {
      toast.error(localizedErrorText(e.message, "Upload impossible"));
    } finally {
      setSending(false);
    }
  };

  const openMealPicker = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("food_logs")
      .select("id, food_name, calories, protein_g, carbs_g, fat_g, image_url")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(8);
    setRecentMeals(data ?? []);
    setShowMealPicker(true);
  };

  const sendMealCard = async (meal: any) => {
    setShowMealPicker(false);
    await send({
      type: "meal_card",
      content: meal.food_name,
      media_url: meal.image_url ?? null,
      meal_data: { calories: meal.calories, protein_g: meal.protein_g, carbs_g: meal.carbs_g, fat_g: meal.fat_g },
    });
  };

  const toggleReaction = async (msgId: string, emoji: string) => {
    if (!user) return;
    const msg = messages.find(m => m.id === msgId);
    const has = msg?.reactions?.some(r => r.user_id === user.id && r.emoji === emoji);
    if (has) {
      await supabase.from("message_reactions").delete().eq("message_id", msgId).eq("user_id", user.id).eq("emoji", emoji);
    } else {
      await supabase.from("message_reactions").insert({ message_id: msgId, user_id: user.id, emoji });
    }
    setReactionFor(null);
  };

  const reportMessage = async (msgId: string) => {
    if (!user) return;
    if (!confirm(tr("Signaler ce message à la modération ?"))) return;
    const { error } = await supabase.from("message_reports").insert({ message_id: msgId, reporter_id: user.id, reason: "inappropriate" });
    if (error) toast.error(tr("Signalement échoué")); else toast.success(tr("Message signalé. Merci 🙏"));
  };

  const togglePin = async (msg: ChatMessage) => {
    if (!isAdmin) return;
    await supabase.from("messages").update({ is_pinned: !msg.is_pinned }).eq("id", msg.id);
    toast.success(msg.is_pinned ? tr("Désépinglé") : tr("Épinglé"));
  };

  const isCommunity = conv?.type === "community";
  const title = conv?.name ?? otherUser?.display_name ?? "Chat";
  const subtitle = conv?.type === "direct"
    ? (otherUser && online.has(otherUser.id) ? tr("en ligne") : tr("hors ligne"))
    : tr(memberCount === 1 ? "{{count}} member" : "{{count}} members", { count: memberCount });

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-card/90 backdrop-blur-xl border-b border-border px-3 py-3 flex items-center gap-3">
        <button onClick={() => navigate("/chat")} className="p-2 rounded-full active:scale-95 text-foreground" aria-label={tr("Retour")}>
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
          isCommunity ? "bg-gradient-to-br from-primary to-secondary text-white" : "bg-muted text-foreground"
        }`}>
          {isCommunity ? "🇨🇲" : (title.charAt(0).toUpperCase())}
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="font-heading font-bold truncate">{title}</h1>
          <p className="text-[11px] text-muted-foreground flex items-center gap-1">
            {conv?.type === "direct" && otherUser && online.has(otherUser.id) && (
              <span className="w-2 h-2 bg-green-500 rounded-full" />
            )}
            {subtitle}
          </p>
        </div>
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-4 space-y-3">
        {messages.map((m) => {
          const mine = m.sender_id === user?.id;
          const isAnnouncement = m.type === "announcement";
          const isSystem = m.type === "system";

          if (isSystem) {
            return (
              <div key={m.id} className="text-center">
                <span className="text-[11px] text-muted-foreground bg-muted/50 rounded-full px-3 py-1 inline-block">{m.content}</span>
              </div>
            );
          }

          if (isAnnouncement) {
            return (
              <motion.div key={m.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                className="bg-secondary/20 border border-secondary/40 rounded-2xl p-3 text-foreground">
                <div className="flex items-center gap-2 mb-1">
                  <Megaphone className="w-4 h-4 text-secondary" />
                  <span className="text-xs font-bold uppercase tracking-wider text-secondary"> {tr("Annonce")} </span>
                </div>
                <p className="whitespace-pre-line text-sm">{m.content}</p>
                <p className="text-[10px] text-muted-foreground mt-1">{formatTime(m.created_at)}</p>
              </motion.div>
            );
          }

          return (
            <motion.div key={m.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
              className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className="max-w-[78%] flex flex-col gap-1">
                {!mine && conv?.type !== "direct" && (
                  <span className="text-[10px] text-muted-foreground ml-2">{m.sender?.display_name ?? tr("Snapper")}</span>
                )}
                <div className="relative group">
                  <button
                    onContextMenu={(e) => { e.preventDefault(); setReactionFor(m.id); }}
                    onDoubleClick={() => setReactionFor(m.id)}
                    className={`text-left rounded-2xl px-3 py-2 ${
                      mine ? "bg-primary text-primary-foreground rounded-br-md" : "bg-card text-foreground rounded-bl-md"
                    } ${m.is_pinned ? "ring-1 ring-secondary" : ""}`}
                  >
                    {m.is_pinned && (
                      <div className="flex items-center gap-1 text-[10px] text-secondary mb-1">
                        <Pin className="w-3 h-3" fill="currentColor" />  {tr("Épinglé")} </div>
                    )}
                    {m.type === "image" && m.media_url && (
                      <img src={m.media_url} alt={tr("Photo partagée")} className="rounded-xl mb-1 max-h-64 object-cover" />
                    )}
                    {m.type === "meal_card" && (
                      <div className="bg-background/30 rounded-xl p-2 mb-1 min-w-[200px]">
                        {m.media_url && <img src={m.media_url} alt={m.content ?? ""} className="rounded-lg mb-2 h-32 w-full object-cover" />}
                        <div className="flex items-center gap-1.5 mb-1">
                          <Utensils className="w-3.5 h-3.5" />
                          <span className="font-heading font-bold text-sm">{m.content}</span>
                        </div>
                        {m.meal_data && (
                          <div className="flex flex-wrap gap-2 text-[11px]">
                            <span className="font-bold">🔥 {m.meal_data.calories} kcal</span>
                            <span> {tr("P")} {Math.round(m.meal_data.protein_g)} {tr("g")} </span>
                            <span> {tr("G")} {Math.round(m.meal_data.carbs_g)} {tr("g")} </span>
                            <span> {tr("L")} {Math.round(m.meal_data.fat_g)} {tr("g")} </span>
                          </div>
                        )}
                      </div>
                    )}
                    {m.content && m.type !== "meal_card" && <p className="whitespace-pre-line text-sm break-words">{m.content}</p>}
                    <div className={`flex items-center justify-end gap-1 mt-0.5 text-[10px] ${mine ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                      <span>{formatTime(m.created_at)}</span>
                      {mine && (
                        (m.read_by ?? []).some(uid => uid !== user?.id) ? <CheckCheck className="w-3 h-3" /> : <Check className="w-3 h-3" />
                      )}
                    </div>
                  </button>
                  {(m.reactions?.length ?? 0) > 0 && (
                    <div className={`flex gap-1 mt-1 flex-wrap ${mine ? "justify-end" : "justify-start"}`}>
                      {Object.entries((m.reactions ?? []).reduce<Record<string, number>>((acc, r) => { acc[r.emoji] = (acc[r.emoji] ?? 0) + 1; return acc; }, {})).map(([emo, n]) => (
                        <button key={emo} onClick={() => toggleReaction(m.id, emo)}
                          className="bg-card border border-border rounded-full px-1.5 py-0.5 text-[11px]">
                          {emo} {n}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className={`flex gap-2 text-[10px] text-muted-foreground ${mine ? "justify-end" : "justify-start"} px-1`}>
                  <button onClick={() => setReactionFor(reactionFor === m.id ? null : m.id)} className="hover:text-foreground"><Smile className="w-3.5 h-3.5" /></button>
                  {!mine && <button onClick={() => reportMessage(m.id)} className="hover:text-destructive"><Flag className="w-3.5 h-3.5" /></button>}
                  {isAdmin && <button onClick={() => togglePin(m)} className="hover:text-secondary"><Pin className="w-3.5 h-3.5" /></button>}
                </div>

                <AnimatePresence>
                  {reactionFor === m.id && (
                    <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }}
                      className={`flex gap-1 bg-card border border-border rounded-full p-1.5 shadow-lg ${mine ? "self-end" : "self-start"}`}>
                      {REACTIONS.map(emo => (
                        <button key={emo} onClick={() => toggleReaction(m.id, emo)} className="text-lg hover:scale-125 transition">{emo}</button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Meal picker sheet */}
      <AnimatePresence>
        {showMealPicker && (
          <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
            className="fixed inset-x-0 bottom-0 z-40 bg-card rounded-t-3xl p-4 max-h-[70vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-heading font-bold"> {tr("Partager un repas")} </h3>
              <button onClick={() => setShowMealPicker(false)} className="p-1.5 rounded-full bg-muted"><X className="w-4 h-4" /></button>
            </div>
            {recentMeals.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6"> {tr("Aucun repas récent à partager.")} </p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {recentMeals.map(meal => (
                  <button key={meal.id} onClick={() => sendMealCard(meal)} className="bg-background rounded-xl p-2 text-left active:scale-95">
                    {meal.image_url && <img src={meal.image_url} alt={meal.food_name} className="rounded-lg h-20 w-full object-cover mb-1" />}
                    <p className="text-xs font-bold truncate">{meal.food_name}</p>
                    <p className="text-[11px] text-secondary font-bold">{meal.calories} kcal</p>
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Composer */}
      <div className="sticky bottom-0 bg-card/95 backdrop-blur-xl border-t border-border px-2 py-2">
        {announceMode && (
          <div className="flex items-center justify-between bg-secondary/15 border border-secondary/40 rounded-lg px-2 py-1 mb-2">
            <span className="text-xs text-secondary flex items-center gap-1"><Megaphone className="w-3 h-3" />  {tr("Mode annonce")} </span>
            <button onClick={() => setAnnounceMode(false)} className="text-secondary"><X className="w-3 h-3" /></button>
          </div>
        )}
        <div className="flex items-end gap-1.5">
          <input ref={fileRef} type="file" accept="image/*" className="hidden"
            onChange={(e) => e.target.files?.[0] && onPickImage(e.target.files[0])} />
          <button onClick={() => fileRef.current?.click()} className="p-2.5 rounded-full bg-muted text-foreground active:scale-95" aria-label={tr("Photo")}>
            <ImageIcon className="w-5 h-5" />
          </button>
          <button onClick={openMealPicker} className="p-2.5 rounded-full bg-muted text-foreground active:scale-95" aria-label={tr("Partager un repas")}>
            <Utensils className="w-5 h-5" />
          </button>
          {isAdmin && isCommunity && (
            <button onClick={() => setAnnounceMode(v => !v)} className={`p-2.5 rounded-full active:scale-95 ${announceMode ? "bg-secondary text-secondary-foreground" : "bg-muted text-foreground"}`} aria-label={tr("Annonce admin")}>
              <Megaphone className="w-5 h-5" />
            </button>
          )}
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            rows={1}
            placeholder={announceMode ? tr("Annonce communauté…") : tr("Message…")}
            className="flex-1 bg-input rounded-2xl px-3 py-2 text-sm resize-none max-h-24 focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <button onClick={() => send()} disabled={sending || !input.trim()}
            className="p-2.5 rounded-full bg-primary text-primary-foreground active:scale-95 disabled:opacity-40" aria-label={tr("Envoyer")}>
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConversationScreen;
