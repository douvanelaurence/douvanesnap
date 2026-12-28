import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Loader2, ArrowLeft, Salad, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/LanguageContext";
import { functionErrorMessage } from "@/lib/localizedErrors";

type Msg = { id?: string; role: "user" | "assistant"; content: string; created_at?: string };

const GREETING = "Bonjour 👩‍⚕️🥗 Je suis votre nutritionniste IA, spécialisée en cuisine camerounaise. Posez-moi vos questions sur votre alimentation, vos objectifs ou vos repas du jour !";

const SUGGESTIONS = [
  "Est-ce que je mange assez de protéines aujourd'hui ?",
  "Comment perdre du poids avec des plats camerounais ?",
  "Que me proposez-vous pour le dîner ce soir ?",
];

const NutritionistScreen = () => {
  useTranslation();
  const { language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const greeting = useMemo<Msg>(() => ({ role: "assistant", content: tr(GREETING) }), [language]);
  const greetingRef = useRef(greeting);
  greetingRef.current = greeting;
  const [messages, setMessages] = useState<Msg[]>([greeting]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("chatbot_messages")
        .select("id, role, content, created_at")
        .eq("user_id", user.id)
        .eq("bot", "nutritionist")
        .order("created_at", { ascending: true })
        .limit(200);
      if (!cancelled && data && data.length > 0) {
        setMessages([greetingRef.current, ...(data as Msg[])]);
      }
    })();
    return () => { cancelled = true; };
  }, [user?.id]);

  useEffect(() => {
    setMessages(previous => previous.length && !previous[0].id && previous[0].role === "assistant"
      ? [greeting, ...previous.slice(1)] : previous);
  }, [greeting]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  const persist = async (role: "user" | "assistant", content: string) => {
    if (!user) return;
    await supabase.from("chatbot_messages").insert({ user_id: user.id, role, content, bot: "nutritionist" });
  };

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending || !user) return;
    const userMsg: Msg = { role: "user", content: trimmed };
    const newMsgs = [...messages, userMsg];
    setMessages(newMsgs);
    setInput("");
    setSending(true);
    persist("user", trimmed);

    try {
      const payload = newMsgs.slice(1).slice(-12).map((m) => ({ role: m.role, content: m.content }));
      const { data, error } = await supabase.functions.invoke("nutritionist-chat", { body: { messages: payload, lang: language } });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      const reply: string = (data as any).reply || "…";
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
      persist("assistant", reply);
    } catch (e: any) {
      const msg = await functionErrorMessage(e, "Erreur de connexion à la nutritionniste.");
      toast.error(msg);
      setMessages((prev) => [...prev, { role: "assistant", content: `⚠️ ${msg}` }]);
    } finally {
      setSending(false);
    }
  };

  const clearHistory = async () => {
    if (!user) return;
    if (!confirm(tr("Effacer toute la conversation avec la nutritionniste ?"))) return;
    await supabase.from("chatbot_messages").delete().eq("user_id", user.id).eq("bot", "nutritionist");
    setMessages([greeting]);
    toast.success(tr("Historique effacé"));
  };

  return (
    <div className="min-h-screen flex flex-col bg-background pb-28">
      <header className="sticky top-0 z-30 px-4 py-3 bg-card/80 backdrop-blur-xl border-b border-border flex items-center justify-between">
        <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-muted">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-hud-orange flex items-center justify-center">
            <Salad className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-headline text-base font-bold leading-tight"> {tr("Nutritionniste IA")} </h1>
            <p className="text-[10px] text-muted-foreground flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />  {tr("en ligne")} </p>
          </div>
        </div>
        <button onClick={clearHistory} className="p-2 rounded-full hover:bg-muted text-muted-foreground" aria-label={tr("Effacer")}>
          <Trash2 className="w-4 h-4" />
        </button>
      </header>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-4 space-y-2 bg-[radial-gradient(circle_at_top,rgba(34,197,94,0.05),transparent_50%)]">
        <AnimatePresence initial={false}>
          {messages.map((m, i) => (
            <motion.div
              key={m.id ?? i}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[82%] px-3.5 py-2.5 text-[14px] leading-snug whitespace-pre-wrap break-words shadow-sm ${
                  m.role === "user"
                    ? "bg-emerald-600 text-white rounded-2xl rounded-br-sm"
                    : "bg-card text-card-foreground rounded-2xl rounded-bl-sm border border-border"
                }`}
              >
                {m.content}
              </div>
            </motion.div>
          ))}
          {sending && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
              <div className="bg-card border border-border rounded-2xl rounded-bl-sm px-4 py-3 flex gap-1">
                <Dot delay={0} /><Dot delay={0.15} /><Dot delay={0.3} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {messages.length <= 2 && !sending && (
        <div className="px-3 pb-2 flex flex-col gap-2">
          {SUGGESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => send(tr(q))}
              className="text-left px-4 py-2.5 rounded-2xl bg-muted text-foreground text-xs font-medium border border-border hover:bg-card active:scale-[0.98] transition"
            >
              💬 {tr(q)}
            </button>
          ))}
        </div>
      )}

      <div className="sticky bottom-20 left-0 right-0 px-3 pt-2">
        <div className="flex items-end gap-2 bg-card border border-border rounded-3xl px-3 py-2 shadow-lg">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            placeholder={tr("Posez votre question…")}
            rows={1}
            className="flex-1 resize-none bg-transparent outline-none text-sm py-2 max-h-32"
          />
          <button
            onClick={() => send(input)}
            disabled={!input.trim() || sending}
            className="p-2.5 rounded-full bg-gradient-to-br from-emerald-500 to-hud-orange text-white disabled:opacity-40 active:scale-95"
            aria-label={tr("Envoyer")}
          >
            {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
};

const Dot = ({ delay }: { delay: number }) => (
  <motion.span
    className="w-1.5 h-1.5 rounded-full bg-muted-foreground"
    animate={{ y: [0, -3, 0], opacity: [0.4, 1, 0.4] }}
    transition={{ duration: 0.9, repeat: Infinity, delay }}
  />
);

export default NutritionistScreen;
