import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getSessionId } from "@/lib/session";
import { motion } from "framer-motion";
import { ArrowLeft, Drumstick, Wheat, Droplets } from "lucide-react";
import { Button } from "@/components/ui/button";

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
      let label = new Date(dateStr + "T00:00:00").toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
      if (dateStr === todayStr) label = "Today";
      else if (dateStr === yesterdayStr) label = "Yesterday";

      map.set(dateStr, {
        date: dateStr,
        label,
        meals: [],
        totals: { calories: 0, protein: 0, carbs: 0, fat: 0 },
      });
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

interface HistoryScreenProps {
  onBack: () => void;
}

const HistoryScreen = ({ onBack }: HistoryScreenProps) => {
  const sessionId = getSessionId();

  const { data: days = [], isLoading } = useQuery({
    queryKey: ["history", sessionId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("food_logs")
        .select("*")
        .eq("session_id", sessionId)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return groupByDay(data);
    },
  });

  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      className="flex flex-col min-h-screen px-4 py-6 gap-4"
    >
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full"
          onClick={onBack}
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h1 className="font-heading font-bold text-xl text-foreground">History</h1>
      </div>

      {isLoading && (
        <div className="flex-1 flex items-center justify-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="w-8 h-8 rounded-full border-2 border-muted border-t-primary"
          />
        </div>
      )}

      {!isLoading && days.length === 0 && (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground text-sm">No meals logged yet. Snap your first meal!</p>
        </div>
      )}

      {/* Day groups */}
      <div className="space-y-5">
        {days.map((day, di) => (
          <motion.div
            key={day.date}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: di * 0.05 }}
            className="space-y-2"
          >
            {/* Day header */}
            <div className="flex items-center justify-between">
              <h2 className="font-heading font-semibold text-sm text-foreground">
                {day.label}
              </h2>
              <span className="font-heading font-bold text-primary text-sm">
                {day.totals.calories} cal
              </span>
            </div>

            {/* Day macros summary */}
            <div className="flex gap-3 text-[11px]">
              <span className="flex items-center gap-1 text-primary">
                <Drumstick className="w-3 h-3" /> {day.totals.protein.toFixed(0)}g
              </span>
              <span className="flex items-center gap-1 text-blue-400">
                <Wheat className="w-3 h-3" /> {day.totals.carbs.toFixed(0)}g
              </span>
              <span className="flex items-center gap-1 text-amber-400">
                <Droplets className="w-3 h-3" /> {day.totals.fat.toFixed(0)}g
              </span>
            </div>

            {/* Meals */}
            <div className="space-y-1.5">
              {day.meals.map((meal) => (
                <div
                  key={meal.id}
                  className="flex items-center gap-3 rounded-xl border border-border bg-card p-3"
                >
                  {meal.image_url && (
                    <img
                      src={meal.image_url}
                      alt={meal.food_name}
                      className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-heading font-semibold text-sm text-foreground truncate">
                      {meal.food_name}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {new Date(meal.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <p className="font-heading font-bold text-primary text-base flex-shrink-0">
                    {meal.calories}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
};

export default HistoryScreen;
