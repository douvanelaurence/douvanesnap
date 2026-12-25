import { getLocale } from "@/lib/i18n";
import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { ArrowLeft, Share2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { toast } from "sonner";

const WeeklyReportScreen = () => {
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile } = useProfile();
  const goal = profile?.daily_goal_kcal || 2000;

  const { data: report } = useQuery({
    queryKey: ["weekly-report", user?.id, i18n.language],
    queryFn: async () => {
      if (!user) return null;
      const now = new Date();
      const weekAgo = new Date(now);
      weekAgo.setDate(now.getDate() - 7);

      const { data: logs } = await supabase
        .from("food_logs")
        .select("*")
        .eq("user_id", user.id)
        .gte("created_at", weekAgo.toISOString())
        .order("created_at", { ascending: false });

      if (!logs || logs.length === 0) return { avgCal: 0, bestDay: "-", topFood: "-", totalSnaps: 0, days: {} };

      // Group by day
      const days: Record<string, { calories: number; meals: string[] }> = {};
      for (const l of logs) {
        const d = new Date(l.created_at).toISOString().slice(0, 10);
        if (!days[d]) days[d] = { calories: 0, meals: [] };
        days[d].calories += l.calories;
        days[d].meals.push(l.food_name);
      }

      const dayEntries = Object.entries(days);
      const avgCal = Math.round(dayEntries.reduce((s, [, d]) => s + d.calories, 0) / Math.max(dayEntries.length, 1));
      const bestDay = dayEntries.sort((a, b) => a[1].calories - b[1].calories)[0]?.[0] || "-";

      // Most logged food
      const foodCount: Record<string, number> = {};
      logs.forEach((l) => { foodCount[l.food_name] = (foodCount[l.food_name] || 0) + 1; });
      const topFood = Object.entries(foodCount).sort((a, b) => b[1] - a[1])[0]?.[0] || "-";

      return { avgCal, bestDay: new Date(bestDay + "T00:00:00").toLocaleDateString(getLocale(), { weekday: "long" }), topFood, totalSnaps: logs.length };
    },
    enabled: !!user,
  });

  const pct = report ? Math.min((report.avgCal / goal) * 100, 100) : 0;

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: tr("DaveSnap Weekly Report"),
          text: tr("My weekly average: {{calories}} kcal/day • {{snaps}} snaps this week! 📸", { calories: report?.avgCal, snaps: report?.totalSnaps }),
        });
      } catch { /* cancelled */ }
    } else {
      toast.info(tr("Share not supported on this device"));
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-h-screen px-6 py-6 pb-32">
      <div className="flex items-center gap-3 mb-8">
        <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-full bg-hud-card flex items-center justify-center text-hud-text-dim hover:text-hud-text active:scale-95">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-headline font-bold text-hud-text"> {tr("Weekly Report")} </h1>
      </div>

      {/* Calorie ring */}
      <div className="flex justify-center mb-8">
        <div className="relative w-48 h-48">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
            <circle className="text-hud-card-high" cx="50" cy="50" fill="none" r="42" stroke="currentColor" strokeWidth="8" />
            <circle cx="50" cy="50" fill="none" r="42" stroke="url(#wr-grad)" strokeWidth="8"
              strokeDasharray="263.9" strokeDashoffset={263.9 - (263.9 * pct / 100)} strokeLinecap="round" />
            <defs>
              <linearGradient id="wr-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0ea5e9" />
                <stop offset="100%" stopColor="#f97316" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-headline font-bold text-hud-text">{report?.avgCal || 0}</span>
            <span className="text-xs text-hud-text-dim font-label uppercase"> {tr("avg kcal/day")} </span>
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        {[
          { label: "Best Day", value: report?.bestDay || "-", icon: "🏆" },
          { label: "Top Food", value: report?.topFood || "-", icon: "🍽️" },
          { label: "Total Snaps", value: String(report?.totalSnaps || 0), icon: "📸" },
          { label: "Daily Goal", value: `${goal} kcal`, icon: "🎯" },
        ].map((s) => (
          <div key={s.label} className="bg-hud-card p-4 rounded-2xl">
            <div className="flex items-center gap-2 mb-2">
              <span>{s.icon}</span>
              <span className="text-[10px] font-label font-bold uppercase tracking-wider text-hud-text-dim">{tr(s.label)}</span>
            </div>
            <p className="font-headline font-bold text-hud-text truncate">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Share */}
      <button onClick={handleShare}
        className="w-full py-4 rounded-2xl bg-gradient-to-r from-hud-blue to-hud-orange text-white font-headline font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95">
        <Share2 className="w-4 h-4" />  {tr("Share Report")} </button>
    </motion.div>
  );
};

export default WeeklyReportScreen;
