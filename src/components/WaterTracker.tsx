import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { Droplets, Plus } from "lucide-react";
import { useWaterLog } from "@/hooks/useWaterLog";

const GOAL = 8;

const WaterTracker = () => {
  useTranslation();
  const { glasses, addGlass } = useWaterLog();
  const pct = Math.min((glasses / GOAL) * 100, 100);

  return (
    <div className="bg-hud-card p-5 rounded-2xl">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Droplets className="w-5 h-5 text-hud-blue" />
          <span className="font-label text-xs font-bold uppercase tracking-wider text-hud-text-dim"> {tr("Water")} </span>
        </div>
        <span className="font-headline font-bold text-hud-text">{glasses}/{GOAL} 💧</span>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex-1 h-3 bg-hud-card-high rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-hud-blue rounded-full"
            animate={{ width: `${pct}%` }}
            transition={{ type: "spring", stiffness: 200 }}
          />
        </div>
        <button
          onClick={() => addGlass.mutate()}
          disabled={addGlass.isPending}
          className="w-10 h-10 rounded-full bg-hud-blue/20 text-hud-blue flex items-center justify-center active:scale-90 transition-transform hover:bg-hud-blue/30"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

export default WaterTracker;
