import { getLocale } from "@/lib/i18n";
import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { motion } from "framer-motion";
import { History, ChevronRight, Loader2 } from "lucide-react";
import TopBar from "@/components/TopBar";

interface DayGroup {
  date: string;
  label: string;
  meals: {
    id: string;
    food_name: string;
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    image_url: string | null;
    created_at: string;
  }[];
  totals: { calories: number; protein: number; carbs: number; fat: number };
}

function groupByDay(rows: any[]): DayGroup[] {
  const map = new Map<string, DayGroup>();
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const todayStr = fmt(today);
  const yesterdayStr = fmt(yesterday);

  for (const r of rows) {
    const dateStr = fmt(new Date(r.created_at));
    if (!map.has(dateStr)) {
      let label = new Date(dateStr + "T00:00:00").toLocaleDateString(getLocale(), {
        weekday: "short", month: "short", day: "numeric",
      });
      if (dateStr === todayStr) label = "Today";
      else if (dateStr === yesterdayStr) label = "Yesterday";
      map.set(dateStr, { date: dateStr, label, meals: [], totals: { calories: 0, protein: 0, carbs: 0, fat: 0 } });
    }
    const group = map.get(dateStr)!;
    group.meals.push(r);
    group.totals.calories += r.calories;
    group.totals.protein += Number(r.protein_g);
    group.totals.carbs += Number(r.carbs_g);
    group.totals.fat += Number(r.fat_g);
  }

  return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
}

const HistoryScreen = () => {
  const { i18n } = useTranslation();
  const { user } = useAuth();

  const { data: days = [], isLoading } = useQuery({
    queryKey: ["history", user?.id, i18n.language],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("food_logs")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return groupByDay(data);
    },
    enabled: !!user,
  });

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="min-h-screen pb-32">
      <TopBar />
      <main className="pt-24 pb-8 px-6">
        {/* Hero section */}
        <section className="mb-8">
          <h2 className="font-headline text-hud-text-dim uppercase tracking-widest text-sm font-bold flex items-center gap-2 mb-4">
            <History className="w-4 h-4 text-hud-blue" />  {tr("Recent Snaps")} </h2>
        </section>

        {isLoading && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-hud-blue animate-spin" />
          </div>
        )}

        {!isLoading && days.length === 0 && (
          <div className="flex items-center justify-center py-20">
            <p className="text-hud-text-dim text-sm"> {tr("No meals logged yet. Snap your first meal!")} </p>
          </div>
        )}

        <div className="space-y-6">
          {days.map((day, di) => (
            <motion.div
              key={day.date}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: di * 0.05 }}
              className="space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-headline font-bold text-hud-text text-lg">{tr(day.label)}</h3>
                <span className="font-label text-hud-orange font-bold text-sm">{day.totals.calories}  {tr("KCAL")} </span>
              </div>

              <div className="space-y-3">
                {day.meals.map((meal) => (
                  <div
                    key={meal.id}
                    className="group bg-hud-card hover:bg-hud-card-high transition-all duration-300 rounded-2xl p-4 flex gap-4 items-center shadow-xl"
                  >
                    {meal.image_url ? (
                      <div className="relative w-20 h-20 rounded-2xl overflow-hidden flex-shrink-0">
                        <img src={meal.image_url} alt={meal.food_name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                      </div>
                    ) : (
                      <div className="w-20 h-20 rounded-2xl bg-hud-card-high flex items-center justify-center flex-shrink-0">
                        <span className="text-2xl">🍽️</span>
                      </div>
                    )}
                    <div className="flex-grow min-w-0">
                      <h4 className="font-headline text-lg font-bold text-hud-text truncate">{meal.food_name}</h4>
                      <div className="flex items-center gap-3 text-hud-text-dim mt-1">
                        <span className="font-label text-xs">
                          {new Date(meal.created_at).toLocaleTimeString(getLocale(), { hour: "2-digit", minute: "2-digit" })}
                        </span>
                        <div className="w-1 h-1 rounded-full bg-hud-outline" />
                        <span className="font-label text-xs">{meal.protein_g} {tr("g P •")} {meal.carbs_g} {tr("g C •")} {meal.fat_g} {tr("g F")} </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="font-label text-hud-orange font-bold text-sm">{meal.calories}</span>
                      <ChevronRight className="w-4 h-4 text-hud-text-dim/30" />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </main>
    </motion.div>
  );
};

export default HistoryScreen;
