import { getLocale } from "@/lib/i18n";
import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { MessageSquarePlus, Pin, Users, Bot, ArrowLeft } from "lucide-react";
import { useConversations } from "@/hooks/useConversations";
import { useOnlinePresence } from "@/hooks/useOnlinePresence";
import TopBar from "@/components/TopBar";

const formatTime = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) {
    return d.toLocaleTimeString(getLocale(), { hour: "2-digit", minute: "2-digit" });
  }
  const diffDays = Math.floor((today.getTime() - d.getTime()) / 86400000);
  if (diffDays < 7) return d.toLocaleDateString(getLocale(), { weekday: "short" });
  return d.toLocaleDateString(getLocale(), { day: "2-digit", month: "2-digit" });
};

const ChatListScreen = () => {
  useTranslation();
  const navigate = useNavigate();
  const { conversations, loading } = useConversations();
  const online = useOnlinePresence();

  return (
    <div className="min-h-screen bg-background pt-20 pb-28">
      <TopBar />
      <div className="px-4 pt-4 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 rounded-full bg-card text-foreground active:scale-95">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-heading text-2xl font-bold text-gradient-hud"> {tr("Chat")} </h1>
            <p className="text-xs text-muted-foreground"> {tr("Discute avec la communauté DaveSnap")} </p>
          </div>
        </div>
        <button
          onClick={() => navigate("/chat/new")}
          className="p-3 rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 active:scale-90"
          aria-label={tr("Nouvelle discussion")}
        >
          <MessageSquarePlus className="w-5 h-5" />
        </button>
      </div>

      <div className="px-3 mt-2 space-y-2">
        {loading ? (
          <div className="text-center text-muted-foreground py-12 text-sm"> {tr("Chargement…")} </div>
        ) : conversations.length === 0 ? (
          <div className="text-center text-muted-foreground py-12 px-6">
            <Users className="w-10 h-10 mx-auto mb-3 opacity-50" />
            <p className="text-sm"> {tr("Aucune conversation pour l'instant.")} </p>
            <p className="text-xs mt-1 opacity-70"> {tr("Démarre une discussion ou rejoins la communauté !")} </p>
          </div>
        ) : conversations.map((c, i) => {
          const isCommunity = c.type === "community";
          const isGroup = c.type === "group";
          const title = c.name ?? c.other_user_name ?? "Snapper";
          const isOnline = c.type === "direct" && c.other_user_name && online.size > 0;
          // For DM, presence detection requires the other user_id; we fetch via second call below in the future.
          return (
            <motion.button
              key={c.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              onClick={() => navigate(`/chat/${c.id}`)}
              className={`w-full flex items-center gap-3 p-3 rounded-2xl text-left transition active:scale-[0.98] ${
                isCommunity ? "bg-gradient-to-r from-primary/15 via-card to-secondary/15 border border-primary/30" : "bg-card hover:bg-muted"
              }`}
            >
              <div className="relative shrink-0">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center font-heading font-bold text-lg ${
                  isCommunity ? "bg-gradient-to-br from-primary to-secondary text-white" :
                  isGroup ? "bg-secondary/20 text-secondary" : "bg-muted text-foreground"
                }`}>
                  {isCommunity ? "🇨🇲" : isGroup ? <Users className="w-5 h-5" /> : (title.charAt(0).toUpperCase())}
                </div>
                {c.type === "direct" && isOnline && (
                  <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  {c.is_pinned && <Pin className="w-3 h-3 text-secondary shrink-0" fill="currentColor" />}
                  <h3 className="font-heading font-semibold text-foreground truncate">{title}</h3>
                </div>
                <p className="text-sm text-muted-foreground truncate">{c.last_message_preview ?? tr("Aucun message")}</p>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <span className="text-[10px] text-muted-foreground">{formatTime(c.last_message_at)}</span>
                {c.unread_count > 0 && (
                  <span className="bg-secondary text-secondary-foreground rounded-full min-w-[20px] h-5 px-1.5 flex items-center justify-center text-[10px] font-bold">
                    {c.unread_count > 99 ? "99+" : c.unread_count}
                  </span>
                )}
              </div>
            </motion.button>
          );
        })}

        <button
          onClick={() => navigate("/davebot")}
          className="w-full flex items-center gap-3 p-3 rounded-2xl bg-card border border-primary/20 active:scale-[0.98] mt-3"
        >
          <div className="w-12 h-12 rounded-full bg-primary/20 text-primary flex items-center justify-center">
            <Bot className="w-6 h-6" />
          </div>
          <div className="flex-1 text-left">
            <h3 className="font-heading font-semibold">DaveBot</h3>
            <p className="text-xs text-muted-foreground"> {tr("Ton assistant nutrition IA")} </p>
          </div>
        </button>
      </div>
    </div>
  );
};

export default ChatListScreen;
