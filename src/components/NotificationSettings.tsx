import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { Bell, BellOff } from "lucide-react";
import { useNotifications } from "@/hooks/useNotifications";
import { Switch } from "@/components/ui/switch";

const NotificationSettings = () => {
  useTranslation();
  const { settings, permission, updateSettings, requestPermission } = useNotifications();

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
