import { localizedErrorText } from "@/lib/localizedErrors";
import { getLocale } from "@/lib/i18n";
import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { Send, Loader2, Megaphone, Flame, PartyPopper, AlertTriangle, History, Users } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  useSendBroadcast,
  useBroadcastHistory,
  useUserCount,
  type BroadcastType,
} from "@/hooks/useBroadcast";

const TYPES: {
  value: BroadcastType;
  label: string;
  emoji: string;
  icon: typeof Megaphone;
  ring: string;
  bg: string;
  text: string;
  dot: string;
}[] = [
  { value: "announcement", label: "Annonce", emoji: "📢", icon: Megaphone, ring: "ring-blue-500", bg: "bg-blue-500/15", text: "text-blue-400", dot: "bg-blue-500" },
  { value: "challenge", label: "Défi", emoji: "🔥", icon: Flame, ring: "ring-orange-500", bg: "bg-orange-500/15", text: "text-orange-400", dot: "bg-orange-500" },
  { value: "celebration", label: "Célébration", emoji: "🎉", icon: PartyPopper, ring: "ring-green-500", bg: "bg-green-500/15", text: "text-green-400", dot: "bg-green-500" },
  { value: "important", label: "Important", emoji: "⚠️", icon: AlertTriangle, ring: "ring-red-500", bg: "bg-red-500/15", text: "text-red-400", dot: "bg-red-500" },
];

const BroadcastPanel = () => {
  useTranslation();
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState<BroadcastType>("announcement");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const send = useSendBroadcast();
  const { data: history = [] } = useBroadcastHistory(true);
  const { data: userCount = 0 } = useUserCount(true);

  const meta = TYPES.find((t) => t.value === type)!;
  const canSend = title.trim().length > 0 && message.trim().length > 0;

  const handleSend = async () => {
    setConfirmOpen(false);
    try {
      const res = await send.mutateAsync({ title: title.trim(), message: message.trim(), type });
      toast.success(tr("Notification sent to {{count}} devices 🚀", { count: res.recipients }));
      setTitle("");
      setMessage("");
    } catch (e: any) {
      toast.error(localizedErrorText(e?.message, "Échec de l'envoi"));
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl bg-hud-card space-y-4">
        <h2 className="text-base font-headline font-bold text-hud-text flex items-center gap-2">
           {tr("📢 Envoyer une notification à tous")} </h2>

        <div className="space-y-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={60}
            placeholder={tr("Titre de la notification...")}
            className="w-full px-4 py-3 rounded-xl bg-hud-card-high text-hud-text text-sm outline-none focus:ring-2 focus:ring-hud-blue/50 placeholder:text-hud-text-dim/50"
          />
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={240}
            rows={3}
            placeholder={tr("Écrivez votre message...")}
            className="w-full px-4 py-3 rounded-xl bg-hud-card-high text-hud-text text-sm outline-none resize-none focus:ring-2 focus:ring-hud-blue/50 placeholder:text-hud-text-dim/50"
          />
        </div>

        {/* Type selector */}
        <div className="grid grid-cols-2 gap-2">
          {TYPES.map((t) => {
            const active = t.value === type;
            return (
              <button
                key={t.value}
                onClick={() => setType(t.value)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all active:scale-95 ${
                  active ? `${t.bg} ${t.text} ring-2 ${t.ring}` : "bg-hud-card-high text-hud-text-dim"
                }`}
              >
                <span>{t.emoji}</span>
                {tr(t.label)}
              </button>
            );
          })}
        </div>

        {/* Preview card */}
        <div>
          <p className="text-xs text-hud-text-dim uppercase tracking-wider font-label mb-2"> {tr("Aperçu")} </p>
          <div className="p-4 rounded-2xl bg-hud-card-high border border-white/5 flex gap-3">
            <div className={`w-10 h-10 rounded-xl ${meta.bg} flex items-center justify-center text-lg shrink-0`}>
              {meta.emoji}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-xs font-bold text-hud-text">DaveSnap</span>
                <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                <span className="text-[10px] text-hud-text-dim"> {tr("maintenant")} </span>
              </div>
              <p className="text-sm font-bold text-hud-text truncate">
                {meta.emoji} {title.trim() || tr("Titre de la notification")}
              </p>
              <p className="text-xs text-hud-text-dim line-clamp-2">
                {message.trim() || tr("Votre message apparaîtra ici...")}
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={() => setConfirmOpen(true)}
          disabled={!canSend || send.isPending}
          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-hud-blue to-hud-orange text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-40 active:scale-[0.98] transition-all"
        >
          {send.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
           {tr("Envoyer à tous les utilisateurs 🚀")} </button>
      </div>

      {/* History */}
      <div className="p-5 rounded-2xl bg-hud-card space-y-3">
        <h3 className="text-sm font-headline font-bold text-hud-text flex items-center gap-2">
          <History className="w-4 h-4 text-hud-blue" />  {tr("Historique des envois")} </h3>
        {history.length === 0 ? (
          <p className="text-hud-text-dim text-sm text-center py-4"> {tr("Aucune notification envoyée pour l'instant.")} </p>
        ) : (
          <div className="space-y-2">
            {history.map((h) => {
              const m = TYPES.find((t) => t.value === h.type) ?? TYPES[0];
              return (
                <div key={h.id} className="p-3 rounded-xl bg-hud-card-high flex gap-3">
                  <span className="text-lg shrink-0">{m.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-hud-text truncate">{h.title}</p>
                    <p className="text-xs text-hud-text-dim line-clamp-1">{h.message}</p>
                    <div className="flex items-center gap-3 mt-1 text-[10px] text-hud-text-dim">
                      <span>{new Date(h.sent_at).toLocaleString(getLocale())}</span>
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3" /> {h.total_recipients}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="bg-hud-card border-white/10">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-hud-text"> {tr("Envoyer à")} {userCount}  {tr("utilisateur(s) ?")} </AlertDialogTitle>
            <AlertDialogDescription className="text-hud-text-dim">
               {tr("Cette notification sera envoyée à tous les utilisateurs abonnés. Cette action est irréversible.")} </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-hud-card-high border-white/10 text-hud-text"> {tr("Annuler")} </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleSend}
              className="bg-gradient-to-r from-hud-blue to-hud-orange text-white"
            >
               {tr("Envoyer 🚀")} </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default BroadcastPanel;
