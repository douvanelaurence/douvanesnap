import { useState, useSyncExternalStore } from "react";
import { getPushState, subscribePush, setPushSubscription } from "@/lib/onesignal";
import { useLanguage } from "@/contexts/LanguageContext";
import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { Bell, BellOff } from "lucide-react";
import { useNotifications } from "@/hooks/useNotifications";
import { Switch } from "@/components/ui/switch";

const NotificationSettings = () => {
  useTranslation();
  const { settings, permission, updateSettings, requestPermission } = useNotifications();

  const { language } = useLanguage();
  const push = useSyncExternalStore(subscribePush, getPushState);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushError, setPushError] = useState(false);
  const copy = language === "en" ? {
    title: "Web push notifications", on: "Turn on push notifications", off: "Turn off push notifications",
    active: "Subscribed on this device", inactive: "Not subscribed on this device",
    preview: "Push notifications are available on the published app, not in the preview.",
    missing: "OneSignal App ID is not configured.", unsupported: "Web push is not supported in this browser. On iPhone, add DaveSnap to your Home Screen.",
    error: "Push is unavailable. Check your browser permissions and the OneSignal site setup.", loading: "Connecting to OneSignal…",
    blocked: "If permission is blocked, allow notifications in your browser settings.",
  } : {
    title: "Notifications push", on: "Activer les notifications push", off: "Désactiver les notifications push",
    active: "Abonné sur cet appareil", inactive: "Non abonné sur cet appareil",
    preview: "Les notifications push sont disponibles dans l’application publiée, pas dans l’aperçu.",
    missing: "L’identifiant OneSignal n’est pas configuré.", unsupported: "Ce navigateur ne prend pas en charge les notifications push. Sur iPhone, ajoutez DaveSnap à l’écran d’accueil.",
    error: "Notifications push indisponibles. Vérifiez les autorisations et la configuration du site dans OneSignal.", loading: "Connexion à OneSignal…",
    blocked: "Si l’autorisation est bloquée, autorisez les notifications dans les paramètres du navigateur.",
  };
  const togglePush = async () => {
    setPushBusy(true); setPushError(false);
    try { await setPushSubscription(!push.optedIn); }
    catch { setPushError(true); }
    finally { setPushBusy(false); }
  };

  const masterEnabled = settings.enabled && permission === "granted";

  const toggleMaster = async (next: boolean) => {
    if (next) {
      if (permission !== "granted") {
        const ok = await requestPermission();
        if (!ok) return;
      } else {
        updateSettings({ enabled: true });
      }
    } else {
      updateSettings({ enabled: false });
    }
  };

  return (
    <div className="space-y-3">
      <label className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider flex items-center gap-2">
        {masterEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
         {tr("Notifications")} </label>

      <div className="bg-hud-card rounded-2xl p-4 space-y-3">
        <p className="font-headline text-sm font-bold text-hud-text">{copy.title}</p>
        <p className="text-xs text-hud-text-dim" role="status">
          {push.status === "ready" ? (push.optedIn ? copy.active : copy.inactive)
            : push.status === "preview" ? copy.preview : push.status === "missing" ? copy.missing
            : push.status === "unsupported" ? copy.unsupported : push.status === "error" ? copy.error : copy.loading}
        </p>
        <button type="button" onClick={togglePush} disabled={push.status !== "ready" || pushBusy}
          className="w-full rounded-xl bg-hud-blue px-3 py-3 text-sm font-bold text-white disabled:opacity-50"
          aria-busy={pushBusy}>
          {push.optedIn ? copy.off : copy.on}
        </button>
        {push.status === "ready" && !push.permission && <p className="text-xs text-hud-text-dim">{copy.blocked}</p>}
        {pushError && <p role="alert" className="text-xs text-hud-orange">{copy.error}</p>}
      </div>

      <div className="bg-hud-card rounded-2xl p-4 space-y-4">
        {/* Master */}
        <div className="flex items-center justify-between">
          <div className="flex-1 pr-3">
            <p className="font-headline text-sm font-bold text-hud-text"> {tr("Enable Notifications")} </p>
            <p className="text-xs text-hud-text-dim mt-0.5">
              {permission === "denied"
                ? tr("Blocked — enable in browser settings")
                : tr("Reminders, streaks & goal alerts")}
            </p>
          </div>
          <Switch
            checked={masterEnabled}
            onCheckedChange={toggleMaster}
            disabled={permission === "denied"}
          />
        </div>

        <div className="h-px bg-hud-card-high" />

        {/* Sub-toggles */}
        <div className="space-y-3">
          <Row
            title={tr("Meal Reminders")}
            desc="8:00 · 13:00 · 19:00"
            checked={settings.mealReminders}
            disabled={!masterEnabled}
            onChange={(v) => updateSettings({ mealReminders: v })}
          />
          <Row
            title={tr("Streak Alerts")}
            desc="Don't break your streak 🔥"
            checked={settings.streakAlerts}
            disabled={!masterEnabled}
            onChange={(v) => updateSettings({ streakAlerts: v })}
          />
          <Row
            title={tr("Goal Warnings")}
            desc="When you near your daily kcal"
            checked={settings.goalWarnings}
            disabled={!masterEnabled}
            onChange={(v) => updateSettings({ goalWarnings: v })}
          />
        </div>
      </div>
    </div>
  );
};

const Row = ({
  title,
  desc,
  checked,
  disabled,
  onChange,
}: {
  title: string;
  desc: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) => (
  <div className={`flex items-center justify-between ${disabled ? "opacity-50" : ""}`}>
    <div className="flex-1 pr-3">
      <p className="font-headline text-sm font-bold text-hud-text">{tr(title)}</p>
      <p className="text-xs text-hud-text-dim mt-0.5">{tr(desc)}</p>
    </div>
    <Switch checked={checked} disabled={disabled} onCheckedChange={onChange} />
  </div>
);

export default NotificationSettings;
