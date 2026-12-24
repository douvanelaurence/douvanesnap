import { getLocale } from "@/lib/i18n";
import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { Flame } from "lucide-react";
import TopBar from "@/components/TopBar";
import { useStreak } from "@/hooks/useStreak";
import { useDailyLog } from "@/hooks/useDailyLog";

const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const achievements = [
  { id: "first_snap", label: "First Snap", icon: "📸", desc: "Log your first meal", check: (snaps: number) => snaps >= 1 },
  { id: "streak_7", label: "7-Day Streak", icon: "🔥", desc: "7 consecutive days", check: (_: number, streak: number) => streak >= 7 },
  { id: "kcal_1000", label: "1000 kcal Logged", icon: "⚡", desc: "Log 1000+ kcal total", check: (_: number, __: number, totalCal: number) => totalCal >= 1000 },
  { id: "streak_14", label: "Two Weeks", icon: "💎", desc: "14 day streak", check: (_: number, streak: number) => streak >= 14 },
  { id: "snap_50", label: "50 Snaps", icon: "🏆", desc: "Log 50 meals", check: (snaps: number) => snaps >= 50 },
  { id: "streak_30", label: "One Month", icon: "👑", desc: "30 day streak", check: (_: number, streak: number) => streak >= 30 },
];

const StreakScreen = () => {
  useTranslation();
  const { currentStreak, weekDays } = useStreak();
  const { logs, totals } = useDailyLog();
  const totalSnaps = logs.length; // For achievements, we'd normally query all-time
  const totalCal = totals.calories;

  const todayIdx = (new Date().getDay() + 6) % 7; // Mon=0

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="min-h-screen pb-32">
      <TopBar />
      <main className="pt-24 pb-8 px-6 flex flex-col items-center">
        {/* Streak hero */}
        <div className="relative mb-6">
          <div className="absolute inset-0 bg-hud-orange/20 rounded-full blur-3xl" />
          <div className="relative w-36 h-36 rounded-full bg-hud-card flex flex-col items-center justify-center border-4 border-hud-orange/30">
            <Flame className="w-10 h-10 text-hud-orange mb-1" fill="currentColor" />
            <span className="font-headline text-4xl font-bold text-hud-text">{currentStreak}</span>
            <span className="font-label text-[10px] font-bold uppercase tracking-wider text-hud-text-dim"> {tr("Day Streak")} </span>
          </div>
        </div>

        <h1 className="font-headline text-2xl font-bold text-hud-text mb-2">
          {currentStreak > 0 ? tr("Keep it burning! 🔥") : tr("Start your streak!")}
        </h1>
        <p className="text-hud-text-dim text-sm text-center mb-8 max-w-[280px]">
           {tr("Log at least one meal every day to build your streak. Consistency is key.")} </p>

        {/* Weekly grid */}
        <div className="w-full bg-hud-card p-5 rounded-2xl mb-8">
          <h3 className="font-label text-xs font-bold uppercase tracking-wider text-hud-text-dim mb-4"> {tr("This Week")} </h3>
          <div className="flex justify-between">
            {dayLabels.map((day, i) => {
              const completed = weekDays[i];
              const isToday = i === todayIdx;
              return (
                <div key={new Date(2024, 0, 1 + i).toLocaleDateString(getLocale(), { weekday: "short" })} className="flex flex-col items-center gap-2">
                  <span className="text-[10px] font-label text-hud-text-dim">{new Date(2024, 0, 1 + i).toLocaleDateString(getLocale(), { weekday: "short" })}</span>
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                    completed ? "bg-hud-orange text-white" :
                    isToday ? "bg-hud-blue/20 border-2 border-hud-blue animate-pulse" :
                    "bg-hud-card-high"
                  }`}>
                    {completed ? "✓" : isToday ? (
                      <div className="w-2 h-2 rounded-full bg-hud-blue" />
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-hud-text-dim text-xs text-center italic mb-8"> {tr("Keep snapping, keep winning. 💪")} </p>

        {/* Achievements */}
        <div className="w-full space-y-3">
          <h3 className="font-headline text-lg font-bold text-hud-text mb-4"> {tr("Achievements")} </h3>
          {achievements.map((a) => {
            const unlocked = a.check(totalSnaps, currentStreak, totalCal);
            return (
              <div
                key={a.id}
                className={`flex items-center gap-4 p-4 rounded-2xl transition-all ${
                  unlocked ? "bg-hud-card" : "bg-hud-card/40 opacity-40"
                }`}
              >
                <span className={`text-2xl ${!unlocked ? "grayscale" : ""}`}>{a.icon}</span>
                <div className="flex-1">
                  <p className="font-headline font-bold text-hud-text">{tr(a.label)}</p>
                  <p className="font-label text-xs text-hud-text-dim">{tr(a.desc)}</p>
                </div>
                {unlocked && <span className="text-hud-blue font-label text-xs font-bold uppercase"> {tr("✓ Unlocked")} </span>}
              </div>
            );
          })}
        </div>
      </main>
    </motion.div>
  );
};

export default StreakScreen;
