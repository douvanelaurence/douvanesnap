import { motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { RotateCcw } from "lucide-react";
import type { InputMethod, NutritionData } from "@/pages/SnapScreen";

const methodBadges: Record<InputMethod, { icon: string; label: string }> = {
  photo: { icon: "📸", label: "Photo" },
  barcode: { icon: "📦", label: "Barcode Scan" },
  voice: { icon: "🎙️", label: "Voice" },
};

const ResultsScreen = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as { data: NutritionData; imageUrl: string; method: InputMethod } | null;

  if (!state) {
    navigate("/");
    return null;
  }

  const { data, imageUrl, method } = state;
  const badge = methodBadges[method] || methodBadges.photo;

  const macros = [
    { label: "Protein", value: data.protein_g, color: "text-hud-orange" },
    { label: "Carbs", value: data.carbs_g, color: "text-hud-blue" },
    { label: "Fat", value: data.fat_g, color: "text-hud-blue-light" },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="min-h-screen px-6 py-8 pb-32 flex flex-col gap-6"
    >
      {/* Input method badge */}
      <div className="flex justify-center">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-hud-card text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider">
          {badge.icon} {badge.label}
        </span>
      </div>

      {/* Food image */}
      {imageUrl && (
        <div className="w-full aspect-video rounded-2xl overflow-hidden">
          <img src={imageUrl} alt={data.food_name} className="w-full h-full object-cover" />
        </div>
      )}

      {/* Food name */}
      <h2 className="font-headline font-bold text-2xl text-hud-text text-center">{data.food_name}</h2>

      {/* Calories */}
      <div className="text-center">
        <motion.p
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, type: "spring" }}
          className="text-7xl font-headline font-bold text-gradient-hud"
        >
          {data.calories}
        </motion.p>
        <p className="text-hud-text-dim text-sm mt-1 font-label uppercase tracking-wider">calories</p>
      </div>

      {/* Macros */}
      <div className="flex gap-3 justify-center">
        {macros.map((macro, i) => (
          <motion.div
            key={macro.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + i * 0.1 }}
            className="flex flex-col items-center px-5 py-3 rounded-2xl bg-hud-card"
          >
            <span className={`text-2xl font-headline font-bold ${macro.color}`}>{macro.value}g</span>
            <span className="text-xs text-hud-text-dim font-label">{macro.label}</span>
          </motion.div>
        ))}
      </div>

      {/* Confidence */}
      {data.confidence !== "high" && (
        <p className="text-hud-text-dim text-xs text-center italic">
          ⚠️ Estimated — {data.notes || "portion size may vary"}
        </p>
      )}

      {/* Snap another */}
      <div className="mt-auto pt-4">
        <button
          onClick={() => navigate("/")}
          className="w-full py-4 rounded-2xl border-2 border-hud-blue text-hud-blue font-headline font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-hud-blue/10 transition-colors active:scale-95"
        >
          <RotateCcw className="w-5 h-5" />
          Snap Another
        </button>
      </div>
    </motion.div>
  );
};

export default ResultsScreen;
