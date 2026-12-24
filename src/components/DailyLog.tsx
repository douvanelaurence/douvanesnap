import { getLocale } from "@/lib/i18n";
import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { useDailyLog } from "@/hooks/useDailyLog";
import { Flame, Drumstick, Wheat, Droplets } from "lucide-react";

const DailyLog = () => {
  useTranslation();
  const { logs, totals, isLoading } = useDailyLog();

  if (isLoading) return null;
  if (logs.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full space-y-4"
    >
      {/* Daily totals */}
      <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
        <h3 className="font-heading font-semibold text-sm text-muted-foreground uppercase tracking-wider">
           {tr("Today's Total")} </h3>
        <div className="flex items-baseline gap-2 justify-center">
          <span className="text-5xl font-heading font-bold text-gradient-primary">
            {totals.calories}
          </span>
          <span className="text-muted-foreground text-sm"> {tr("cal")} </span>
        </div>
        <div className="flex justify-center gap-4 text-xs">
          <span className="flex items-center gap-1 text-primary">
            <Drumstick className="w-3 h-3" /> {totals.protein.toFixed(0)} {tr("g")} </span>
          <span className="flex items-center gap-1 text-blue-400">
            <Wheat className="w-3 h-3" /> {totals.carbs.toFixed(0)} {tr("g")} </span>
          <span className="flex items-center gap-1 text-amber-400">
            <Droplets className="w-3 h-3" /> {totals.fat.toFixed(0)} {tr("g")} </span>
        </div>
      </div>

      {/* Meal list */}
      <div className="space-y-2">
        {logs.map((log, i) => (
          <motion.div
            key={log.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}
            className="flex items-center gap-3 rounded-xl border border-border bg-card p-3"
          >
            {log.image_url && (
              <img
                src={log.image_url}
                alt={log.food_name}
                className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
              />
            )}
            <div className="flex-1 min-w-0">
              <p className="font-heading font-semibold text-sm text-foreground truncate">
                {log.food_name}
              </p>
              <p className="text-xs text-muted-foreground">
                {new Date(log.created_at).toLocaleTimeString(getLocale(), {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="font-heading font-bold text-primary text-lg">
                {log.calories}
              </p>
              <p className="text-[10px] text-muted-foreground"> {tr("cal")} </p>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
};

export default DailyLog;
