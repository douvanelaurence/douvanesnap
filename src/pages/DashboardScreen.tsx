import { getLocale } from "@/lib/i18n";
import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { useDailyLog } from "@/hooks/useDailyLog";
import { useProfile } from "@/hooks/useProfile";
import { useStreak } from "@/hooks/useStreak";
import { useNavigate } from "react-router-dom";
import { Flame, ChevronRight, BarChart3, Scale, Salad } from "lucide-react";
import TopBar from "@/components/TopBar";
import WaterTracker from "@/components/WaterTracker";

const DashboardScreen = () => {
  useTranslation();
  const { logs, totals, isLoading } = useDailyLog();
  const { profile } = useProfile();
  const { currentStreak } = useStreak();
  const navigate = useNavigate();
  const goal = profile?.daily_goal_kcal || 2000;
  const pct = Math.min((totals.calories / goal) * 100, 100);
  const displayName = profile?.display_name?.split(" ")[0] || "there";

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="min-h-screen pb-32">
      <TopBar />
      <main className="pt-24 pb-8 px-6 space-y-6">
        {/* Greeting */}
        <section>
          <h2 className="font-headline text-hud-text-dim text-sm font-bold uppercase tracking-[0.2em] mb-1"> {tr("Hey")} {displayName} 👋</h2>
          <p className="font-headline text-3xl font-medium tracking-tight text-hud-text"> {tr("Here's your day.")} </p>
        </section>

        {/* Streak banner */}
        <button onClick={() => navigate("/streak")}
          className="w-full bg-gradient-to-r from-hud-orange/20 to-hud-orange/5 p-4 rounded-2xl flex items-center justify-between active:scale-[0.98] transition-all">
          <div className="flex items-center gap-3">
            <Flame className="w-6 h-6 text-hud-orange" fill="currentColor" />
            <div>
              <p className="font-headline font-bold text-hud-text">🔥 {currentStreak}  {tr("day streak")} </p>
              <p className="text-xs text-hud-text-dim">{currentStreak > 0 ? tr("Keep it up!") : tr("Log a meal to start")}</p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-hud-text-dim" />
        </button>

        {/* Weekly report card */}
        <button onClick={() => navigate("/weekly-report")}
          className="w-full bg-hud-card p-4 rounded-2xl flex items-center justify-between active:scale-[0.98] transition-all">
          <div className="flex items-center gap-3">
            <BarChart3 className="w-5 h-5 text-hud-blue" />
            <div className="text-left">
              <p className="font-headline font-bold text-hud-text text-sm"> {tr("Weekly Report")} </p>
              <p className="text-xs text-hud-text-dim"> {tr("See your progress this week")} </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-hud-text-dim" />
        </button>

        {/* Weight tracker + Nutritionist row */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => navigate("/weight")}
            className="bg-hud-card p-4 rounded-2xl flex flex-col items-start gap-2 active:scale-[0.98] transition-all border border-hud-blue/20"
          >
            <div className="w-9 h-9 rounded-full bg-hud-blue/15 flex items-center justify-center">
              <Scale className="w-4 h-4 text-hud-blue" />
            </div>
            <p className="font-headline font-bold text-hud-text text-sm text-left leading-tight"> {tr("⚖️ Weight Tracker")} </p>
            <p className="text-[10px] text-hud-text-dim text-left"> {tr("BMI · history · target")} </p>
          </button>
          <button
            onClick={() => navigate("/nutritionist")}
            className="bg-gradient-to-br from-emerald-500/20 to-hud-orange/10 p-4 rounded-2xl flex flex-col items-start gap-2 active:scale-[0.98] transition-all border border-emerald-500/30"
          >
            <div className="w-9 h-9 rounded-full bg-emerald-500/20 flex items-center justify-center">
              <Salad className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="font-headline font-bold text-hud-text text-sm text-left leading-tight"> {tr("🥗 Ask Nutritionist")} </p>
            <p className="text-[10px] text-hud-text-dim text-left"> {tr("Personalized advice")} </p>
          </button>
        </div>

        {/* Calorie ring */}
        <div className="relative flex items-center justify-center p-6 bg-hud-card rounded-2xl">
          <div className="relative w-56 h-56">
            <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100">
              <circle className="text-hud-card-high" cx="50" cy="50" fill="none" r="45" stroke="currentColor" strokeWidth="8" />
              <circle cx="50" cy="50" fill="none" r="45" stroke="url(#gradient-ring)" strokeWidth="8"
                strokeDasharray="282.7" strokeDashoffset={282.7 - (282.7 * pct / 100)} strokeLinecap="round"
                className="drop-shadow-[0_0_15px_rgba(14,165,233,0.3)]" />
              <defs>
                <linearGradient id="gradient-ring" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0ea5e9" />
                  <stop offset="100%" stopColor="#f97316" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-headline text-4xl font-bold text-hud-text">
                {Math.max(goal - totals.calories, 0).toLocaleString(getLocale())}
              </span>
              <span className="font-headline text-sm font-bold uppercase tracking-widest text-hud-text-dim mt-1"> {tr("kcal left")} </span>
              <span className="text-xs text-hud-text-dim mt-1">{totals.calories} / {goal}</span>
            </div>
          </div>
        </div>

        {/* Macros */}
        <div className="space-y-4">
          {[
            { label: "Protein", value: totals.protein, max: 180, color: "bg-hud-orange", glow: "shadow-[0_0_10px_rgba(236,106,6,0.4)]" },
            { label: "Carbs", value: totals.carbs, max: 250, color: "bg-hud-blue", glow: "shadow-[0_0_10px_rgba(14,165,233,0.4)]" },
            { label: "Fat", value: totals.fat, max: 70, color: "bg-white", glow: "shadow-[0_0_10px_rgba(255,255,255,0.2)]" },
          ].map((m) => (
            <div key={m.label} className="space-y-2">
              <div className="flex justify-between items-end">
                <span className="font-label text-xs font-bold uppercase tracking-wider text-hud-text-dim">{tr(m.label)}</span>
                <span className="font-headline text-lg font-bold text-hud-text">{m.value.toFixed(0)} {tr("g")} <span className="text-xs text-hud-text-dim">/ {m.max} {tr("g")} </span></span>
              </div>
              <div className="h-3 w-full bg-hud-card-high rounded-full overflow-hidden">
                <div className={`h-full ${m.color} rounded-full ${m.glow}`} style={{ width: `${Math.min((m.value / m.max) * 100, 100)}%` }} />
              </div>
            </div>
          ))}
        </div>

        {/* Water */}
        <WaterTracker />

        {/* Today's Fuel */}
        <section className="space-y-4">
          <h3 className="font-headline text-xl font-bold tracking-tight text-hud-text"> {tr("Today's Fuel")} </h3>
          {logs.length === 0 && !isLoading && (
            <p className="text-hud-text-dim text-sm"> {tr("No meals yet. Snap your first!")} </p>
          )}
          <div className="space-y-3">
            {logs.map((log) => (
              <div key={log.id} className="bg-hud-card p-4 rounded-2xl flex gap-4 items-center group active:scale-[0.98] transition-all">
                {log.image_url ? (
                  <div className="w-16 h-16 rounded-2xl overflow-hidden flex-shrink-0">
                    <img src={log.image_url} alt={log.food_name} className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-hud-card-high flex items-center justify-center flex-shrink-0">
                    <span className="text-2xl">🍽️</span>
                  </div>
                )}
                <div className="flex-grow min-w-0">
                  <p className="font-label text-[10px] font-bold uppercase tracking-[0.15em] text-hud-text-dim">
                    {new Date(log.created_at).toLocaleTimeString(getLocale(), { hour: "2-digit", minute: "2-digit" })}
                  </p>
                  <h4 className="font-headline text-lg font-medium text-hud-text truncate">{log.food_name}</h4>
                  <p className="font-body text-sm text-hud-text-dim">{log.calories}  {tr("kcal •")} {Number(log.protein_g).toFixed(0)} {tr("g Protein")} </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </motion.div>
  );
};

export default DashboardScreen;
