import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Mic, Bot, Trash2, Loader2, Square, AlertCircle, RefreshCw, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import TopBar from "@/components/TopBar";
import { useLanguage } from "@/contexts/LanguageContext";
import { functionErrorMessage } from "@/lib/localizedErrors";

type Msg = { id?: string; role: "user" | "assistant"; content: string; created_at?: string };
type Lang = "fr" | "en";

const QUICK_REPLIES: Record<Lang, { label: string; text: string }[]> = {
  fr: [
    { label: "🔥 Calories du jour", text: "Combien de calories ai-je consommées aujourd'hui ?" },
    { label: "⚖️ Perte de poids", text: "Donne-moi des conseils pour perdre du poids sainement." },
    { label: "🍲 Recette saine", text: "Recette" },
    { label: "📊 Bilan du jour", text: "Bilan" },
    { label: "💪 Motivation", text: "Objectif" },
    { label: "🗓️ Plan repas", text: "Plan repas" },
  ],
  en: [
    { label: "🔥 Today's calories", text: "How many calories have I eaten today?" },
    { label: "⚖️ Weight loss", text: "Give me tips to lose weight in a healthy way." },
    { label: "🍲 Healthy recipe", text: "Recipe" },
    { label: "📊 Daily summary", text: "Summary" },
    { label: "💪 Motivation", text: "Goal" },
    { label: "🗓️ Meal plan", text: "Meal plan" },
  ],
};

const GREETINGS: Record<Lang, string> = {
  fr: "Salut 👋 Je suis **DaveBot**, ton assistant nutrition camerounais. Pose-moi une question, demande une recette, un plan repas ou un bilan du jour ! 🇨🇲",
  en: "Hi 👋 I'm **DaveBot**, your Cameroonian nutrition assistant. Ask me anything — recipes, meal plans, or your daily summary! 🇨🇲",
};

const UI: Record<Lang, { online: string; clearConfirm: string; cleared: string; placeholder: string; voiceUnsupported: string; error: string; errorHelp: string; retry: string; dismiss: string; clearAria: string; sendAria: string; voiceAria: string; langAria: string }> = {
  fr: {
    online: "en ligne · gratuit",
    clearConfirm: "Effacer tout l'historique DaveBot ?",
    cleared: "Historique effacé",
    placeholder: "Pose ta question à DaveBot…",
    voiceUnsupported: "La saisie vocale n'est pas supportée. Utilisez Chrome ou Edge.",
    error: "Erreur de connexion à DaveBot.",
    errorHelp: "Ajoutez des crédits IA dans Workspace settings → Plans & credit usage, puis réessayez.",
    retry: "Réessayer",
    dismiss: "Fermer",
    clearAria: "Effacer l'historique",
    sendAria: "Envoyer",
    voiceAria: "Saisie vocale",
    langAria: "Changer de langue",
  },
  en: {
    online: "online · free",
    clearConfirm: "Clear all DaveBot history?",
    cleared: "History cleared",
    placeholder: "Ask DaveBot anything…",
    voiceUnsupported: "Voice input is not supported. Please use Chrome or Edge.",
    error: "Connection error with DaveBot.",
    errorHelp: "Add AI credits in Workspace settings → Plans & credit usage, then try again.",
    retry: "Try again",
    dismiss: "Dismiss",
    clearAria: "Clear history",
    sendAria: "Send",
    voiceAria: "Voice input",
    langAria: "Change language",
  },
};

const DaveBotScreen = () => {
  useTranslation();
  const { user } = useAuth();
  const { language: lang, setLanguage: setLang, saving: savingLanguage } = useLanguage();
  const greeting = useMemo<Msg>(() => ({ role: "assistant", content: GREETINGS[lang] }), [lang]);
  const greetingRef = useRef(greeting);
  greetingRef.current = greeting;
  const [messages, setMessages] = useState<Msg[]>([greeting]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [failedText, setFailedText] = useState<string | null>(null);
  const [creditsError, setCreditsError] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const t = UI[lang];

  // Only the app greeting changes language; saved conversations stay intact.
  useEffect(() => {
    setMessages((prev) => {
      // Replace only the leading greeting bubble; keep real history intact
      if (prev.length > 0 && prev[0].role === "assistant" && !prev[0].id) {
        return [greeting, ...prev.slice(1)];
      }
      return prev;
    });
  }, [lang, greeting]);


  // Load history
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("chatbot_messages")
        .select("id, role, content, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true })
        .limit(200);
      if (!cancelled && data && data.length > 0) {
        setMessages([greetingRef.current, ...(data as Msg[])]);
      }
    })();
    return () => { cancelled = true; };
  }, [user?.id]);

  useEffect(() => {
    setListening(false);
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.onend = null;
        try { recognitionRef.current.abort(); } catch {}
      }
    };
  }, [lang]);

  // Auto scroll
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  const persist = async (role: "user" | "assistant", content: string) => {
    if (!user) return;
    await supabase.from("chatbot_messages").insert({ user_id: user.id, role, content });
  };

  const send = async (text: string, isRetry = false) => {
    const trimmed = text.trim();
    if (!trimmed || sending || !user) return;

    const userMsg: Msg = { role: "user", content: trimmed };
    const newMsgs: Msg[] = isRetry ? messages : [...messages, userMsg];
    if (!isRetry) {
      setMessages(newMsgs);
      persist("user", trimmed);
    }
    if (!isRetry) setInput("");
    setSending(true);
    setErrorMessage(null);
    setFailedText(null);
    setCreditsError(false);

    try {
      // Send conversation (excluding the greeting bubble) to keep token use low
      const payload = newMsgs
        .slice(1)
        .slice(-12)
        .map((m) => ({ role: m.role, content: m.content }));

      const { data, error } = await supabase.functions.invoke("davebot-chat", {
        body: { messages: payload, lang },
      });

      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);

      const reply: string = (data as any).reply || "…";
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
      persist("assistant", reply);
    } catch (e: any) {
      const msg = await functionErrorMessage(e, t.error);
      const status = e?.context?.status;
      setCreditsError(status === 402 || /credits?\s+(?:are\s+)?exhausted|crédits?\s+ia\s+épuisés/i.test(msg));
      setErrorMessage(msg);
      setFailedText(trimmed);
      toast.error(msg);
    } finally {
      setSending(false);
    }
  };

  const startVoice = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      toast.error(t.voiceUnsupported);
      return;
    }
    if (listening) {
      try { recognitionRef.current?.stop(); } catch {}
      setListening(false);
      return;
    }
    const recognition = new SR();
    recognition.lang = lang === "en" ? "en-US" : "fr-FR";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    let finalText = "";
    recognition.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const tr = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += tr;
        else interim += tr;
      }
      setInput(finalText + interim);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => {
      setListening(false);
      if (finalText.trim()) send(finalText);
    };
    recognitionRef.current = recognition;
    setListening(true);
    try { recognition.start(); } catch { setListening(false); }
  };

  const clearHistory = async () => {
    if (!user) return;
    if (!confirm(t.clearConfirm)) return;
    await supabase.from("chatbot_messages").delete().eq("user_id", user.id);
    setMessages([greeting]);
    toast.success(t.cleared);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background pt-20 pb-28">
      <TopBar />
      <header className="sticky top-20 z-30 px-4 py-3 bg-card/80 backdrop-blur-xl border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-display text-base font-bold leading-tight">DaveBot</h1>
            <p className="text-[10px] text-muted-foreground flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" /> {t.online}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <div
            role="group"
            aria-label={t.langAria}
            className="flex items-center bg-muted rounded-full p-0.5 border border-border"
          >
            {(["fr", "en"] as Lang[]).map((l) => (
              <button
                key={l}
                onClick={() => setLang(l)}
                disabled={savingLanguage || sending}
                aria-label={l === "fr" ? tr("Français") : tr("English")}
                className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full transition ${
                  lang === l
                    ? "bg-gradient-to-br from-primary to-secondary text-white shadow"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                aria-pressed={lang === l}
              >
                {l === "fr" ? tr("🇫🇷 FR") : tr("🇬🇧 EN")}
              </button>
            ))}
          </div>
          <button
            onClick={clearHistory}
            className="p-2 rounded-full hover:bg-muted text-muted-foreground"
            aria-label={t.clearAria}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-4 space-y-2">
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
                    ? "bg-primary text-primary-foreground rounded-2xl rounded-br-sm"
                    : "bg-card text-card-foreground rounded-2xl rounded-bl-sm border border-border"
                }`}
                dangerouslySetInnerHTML={{ __html: renderMarkdownLite(m.content) }}
              />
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

      {errorMessage && (
        <div
          role="alert"
          aria-live="polite"
          className="mx-3 mb-2 rounded-2xl border border-secondary/40 bg-secondary/10 px-3 py-3"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-foreground">{errorMessage}</p>
              {creditsError && (
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{t.errorHelp}</p>
              )}
              <div className="mt-2 flex items-center gap-2">
                {failedText && (
                  <button
                    type="button"
                    onClick={() => void send(failedText, true)}
                    disabled={sending}
                    className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-[11px] font-bold text-secondary-foreground disabled:opacity-50"
                  >
                    <RefreshCw className="h-3 w-3" />
                    {t.retry}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage(null);
                    setFailedText(null);
                    setCreditsError(false);
                  }}
                  aria-label={t.dismiss}
                  className="p-1.5 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick replies */}
      {messages.length <= 2 && !sending && !errorMessage && (
        <div className="px-3 pb-2 flex gap-2 overflow-x-auto no-scrollbar">
          {QUICK_REPLIES[lang].map((q) => (
            <button
              key={q.label}
              onClick={() => send(q.text)}
              className="shrink-0 px-3 py-1.5 rounded-full bg-muted text-foreground text-xs font-medium border border-border hover:bg-card active:scale-95 transition"
            >
              {tr(q.label)}
            </button>
          ))}
        </div>
      )}

      {/* Composer */}
      <div className="sticky bottom-20 left-0 right-0 px-3 pt-2">
        <div className="flex items-end gap-2 bg-card border border-border rounded-3xl px-3 py-2 shadow-lg">
          <button
            onClick={startVoice}
            className={`p-2 rounded-full ${listening ? "bg-secondary text-secondary-foreground animate-pulse" : "text-muted-foreground hover:text-foreground"}`}
            aria-label={t.voiceAria}
          >
            {listening ? <Square className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            placeholder={t.placeholder}
            rows={1}
            className="flex-1 resize-none bg-transparent outline-none text-sm py-2 max-h-32"
          />
          <button
            onClick={() => send(input)}
            disabled={!input.trim() || sending}
            className="p-2.5 rounded-full bg-gradient-to-br from-primary to-secondary text-white disabled:opacity-40 active:scale-95"
            aria-label={t.sendAria}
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

// Tiny markdown: **bold**, *italic*, line breaks. Escapes HTML first.
function renderMarkdownLite(s: string) {
  const esc = s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return esc
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|\s)\*(?!\s)([^*]+?)\*/g, "$1<em>$2</em>")
    .replace(/\n/g, "<br/>");
}

export default DaveBotScreen;
