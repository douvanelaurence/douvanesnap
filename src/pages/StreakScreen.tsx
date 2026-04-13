import { motion } from "framer-motion";
import { Flame } from "lucide-react";
import TopBar from "@/components/TopBar";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const StreakScreen = () => {
  const { user } = useAuth();

  const { data: streakDays = 0 } = useQuery({
    queryKey: ["streak", user?.id],
    queryFn: async () => {
      if (!user) return 0;
      // Calculate streak: count consecutive days with at least 1 food log
      const { data, error } = await supabase
        .from("food_logs")
        .select("created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error || !data) return 0;

      const dates = new Set(data.map(r => new Date(r.created_at).toISOString().slice(0, 10)));
      let streak = 0;
      const d = new Date();
      while (true) {
        const key = d.toISOString().slice(0, 10);
        if (dates.has(key)) {
          streak++;
          d.setDate(d.getDate() - 1);
        } else {
          break;
        }
      }
      return streak;
    },
    enabled: !!user,
  });

  const milestones = [
    { days: 3, label: "Getting Started", icon: "🌱" },
    { days: 7, label: "One Week", icon: "⚡" },
    { days: 14, label: "Two Weeks", icon: "🔥" },
    { days: 30, label: "One Month", icon: "💎" },
    { days: 60, label: "Two Months", icon: "🏆" },
    { days: 100, label: "Century", icon: "👑" },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="min-h-screen pb-32">
      <TopBar />
      <main className="pt-24 pb-8 px-6 flex flex-col items-center">
        {/* Streak hero */}
        <div className="relative mb-8">
          <div className="absolute inset-0 bg-hud-orange/20 rounded-full blur-3xl" />
          <div className="relative w-40 h-40 rounded-full bg-hud-card flex flex-col items-center justify-center border-4 border-hud-orange/30">
            <Flame className="w-12 h-12 text-hud-orange mb-1" fill="currentColor" />
            <span className="font-headline text-4xl font-bold text-hud-text">{streakDays}</span>
            <span className="font-label text-[10px] font-bold uppercase tracking-wider text-hud-text-dim">Day Streak</span>
          </div>
        </div>

        <h1 className="font-headline text-2xl font-bold text-hud-text mb-2">
          {streakDays > 0 ? "Keep it burning! 🔥" : "Start your streak!"}
        </h1>
        <p className="text-hud-text-dim text-sm text-center mb-10 max-w-[280px]">
          Log at least one meal every day to build your streak. Consistency is key.
        </p>

        {/* Milestones */}
        <div className="w-full space-y-3">
          <h3 className="font-headline text-lg font-bold text-hud-text mb-4">Milestones</h3>
          {milestones.map((m) => {
            const reached = streakDays >= m.days;
            return (
              <div
                key={m.days}
                className={`flex items-center gap-4 p-4 rounded-2xl transition-all ${
                  reached ? "bg-hud-card" : "bg-hud-card/40 opacity-50"
                }`}
              >
                <span className="text-2xl">{m.icon}</span>
                <div className="flex-1">
                  <p className="font-headline font-bold text-hud-text">{m.label}</p>
                  <p className="font-label text-xs text-hud-text-dim">{m.days} days</p>
                </div>
                {reached && <span className="text-hud-blue font-label text-xs font-bold uppercase">✓ Achieved</span>}
              </div>
            );
          })}
        </div>
      </main>
    </motion.div>
  );
};

export default StreakScreen;
