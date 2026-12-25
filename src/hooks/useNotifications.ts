import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { t as tr } from "i18next";

export interface NotificationSettings {
  enabled: boolean;
  mealReminders: boolean;
  streakAlerts: boolean;
  goalWarnings: boolean;
}

const STORAGE_KEY = "davesnap_notification_settings_v1";
const SCHEDULE_KEY = "davesnap_notification_schedule_v1";

export const defaultSettings: NotificationSettings = {
  enabled: false,
  mealReminders: true,
  streakAlerts: true,
  goalWarnings: true,
};

const MEAL_TIMES = [
  { hour: 8, label: "Breakfast 🍳", body: "Don't forget to log your breakfast!" },
  { hour: 13, label: "Lunch 🍽️", body: "Time for lunch — snap it before you eat!" },
  { hour: 19, label: "Dinner 🌙", body: "Log your dinner to keep your streak alive 🔥" },
];

export const loadSettings = (): NotificationSettings => {
  if (typeof window === "undefined") return defaultSettings;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSettings;
    return { ...defaultSettings, ...JSON.parse(raw) };
  } catch {
    return defaultSettings;
  }
};

export const saveSettings = (s: NotificationSettings) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
};

const showLocalNotification = (title: string, body: string) => {
  try {
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    new Notification(title, { body, icon: "/placeholder.svg", badge: "/placeholder.svg" });
  } catch {
    // ignore
  }
};

const getNextTrigger = (hour: number) => {
  const now = new Date();
  const next = new Date();
  next.setHours(hour, 0, 0, 0);
  if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1);
  return next.getTime();
};

export const useNotifications = () => {
  const [settings, setSettings] = useState<NotificationSettings>(defaultSettings);
  const [permission, setPermission] = useState<NotificationPermission>("default");

  useEffect(() => {
    setSettings(loadSettings());
    if (typeof Notification !== "undefined") setPermission(Notification.permission);
  }, []);

  const updateSettings = useCallback((next: Partial<NotificationSettings>) => {
    setSettings((prev) => {
      const merged = { ...prev, ...next };
      saveSettings(merged);
      return merged;
    });
  }, []);

  const requestPermission = useCallback(async () => {
    if (typeof Notification === "undefined") {
      toast.error(tr("Notifications not supported on this device"));
      return false;
    }
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result === "granted") {
        updateSettings({ enabled: true });
        toast.success(tr("Notifications enabled 🔔"));
        return true;
      }
      toast.info(tr("Notifications blocked. Enable them in browser settings."));
      return false;
    } catch {
      toast.error(tr("Could not enable notifications"));
      return false;
    }
  }, [updateSettings]);

  // Scheduling loop
  useEffect(() => {
    if (!settings.enabled || permission !== "granted") return;

    const checkAndFire = () => {
      if (!settings.mealReminders) return;
      const now = Date.now();
      const schedule: Record<string, number> = (() => {
        try { return JSON.parse(localStorage.getItem(SCHEDULE_KEY) || "{}"); } catch { return {}; }
      })();

      MEAL_TIMES.forEach(({ hour, label, body }) => {
        const key = `meal_${hour}`;
        const nextTrigger = schedule[key] || getNextTrigger(hour);
        if (now >= nextTrigger) {
          showLocalNotification(`DaveSnap — ${tr(label)}`, tr(body));
          schedule[key] = getNextTrigger(hour);
        } else if (!schedule[key]) {
          schedule[key] = nextTrigger;
        }
      });

      localStorage.setItem(SCHEDULE_KEY, JSON.stringify(schedule));
    };

    checkAndFire();
    const interval = setInterval(checkAndFire, 60_000);
    return () => clearInterval(interval);
  }, [settings.enabled, settings.mealReminders, permission]);

  const fireStreakAlert = useCallback((streak: number) => {
    if (!settings.enabled || !settings.streakAlerts || permission !== "granted") return;
    showLocalNotification(tr("🔥 Streak alert!"), tr("You're on a {{streak}}-day streak. Don't break it — log a meal!", { streak }));
  }, [settings, permission]);

  const fireGoalWarning = useCallback((current: number, goal: number) => {
    if (!settings.enabled || !settings.goalWarnings || permission !== "granted") return;
    const pct = (current / goal) * 100;
    if (pct >= 100) {
      showLocalNotification(tr("⚠️ Calorie goal reached"), tr("You've hit {{current}}/{{goal}} kcal today.", { current, goal }));
    } else if (pct >= 90) {
      showLocalNotification(tr("📊 Almost there"), tr("{{current}}/{{goal}} kcal — {{left}} kcal left.", { current, goal, left: goal - current }));
    }
  }, [settings, permission]);

  return { settings, permission, updateSettings, requestPermission, fireStreakAlert, fireGoalWarning };
};
