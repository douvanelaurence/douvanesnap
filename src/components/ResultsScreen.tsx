import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { RotateCcw } from "lucide-react";

interface NutritionData {
  food_name: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  confidence: "high" | "medium" | "low";
  notes: string;
}

interface ResultsScreenProps {
  data: NutritionData;
  imageUrl: string;
  onReset: () => void;
}

const macroColors: Record<string, string> = {
  Protein: "bg-primary/20 text-primary border-primary/30",
  Carbs: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  Fat: "bg-amber-500/20 text-amber-400 border-amber-500/30",
};

const ResultsScreen = ({ data, imageUrl, onReset }: ResultsScreenProps) => {
  const macros = [
    { label: "Protein", value: data.protein_g },
    { label: "Carbs", value: data.carbs_g },
    { label: "Fat", value: data.fat_g },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="flex flex-col min-h-screen px-6 py-8 gap-6"
    >
      {/* Food image */}
      <div className="w-full aspect-video rounded-2xl overflow-hidden border border-border">
        <img
          src={imageUrl}
          alt={data.food_name}
          className="w-full h-full object-cover"
        />
      </div>

      {/* Food name */}
      <h2 className="font-heading font-bold text-2xl text-foreground text-center">
        {data.food_name}
      </h2>

      {/* Calories */}
      <div className="text-center">
        <motion.p
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, type: "spring" }}
          className="text-7xl font-heading font-bold text-gradient-primary"
        >
          {data.calories}
        </motion.p>
        <p className="text-muted-foreground text-sm mt-1">calories</p>
      </div>

      {/* Macros */}
      <div className="flex gap-3 justify-center">
        {macros.map((macro, i) => (
          <motion.div
            key={macro.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + i * 0.1 }}
            className={`flex flex-col items-center px-5 py-3 rounded-2xl border ${macroColors[macro.label]}`}
          >
            <span className="text-2xl font-heading font-bold">{macro.value}g</span>
            <span className="text-xs opacity-70">{macro.label}</span>
          </motion.div>
        ))}
      </div>

      {/* Confidence */}
      {data.confidence !== "high" && (
        <p className="text-muted-foreground text-xs text-center italic">
          ⚠️ Estimated — {data.notes || "portion size may vary"}
        </p>
      )}

      {/* Snap another */}
      <div className="mt-auto pt-4">
        <Button
          variant="snapOutline"
          size="lg"
          className="w-full"
          onClick={onReset}
        >
          <RotateCcw className="w-5 h-5 mr-2" />
          Snap another
        </Button>
      </div>
    </motion.div>
  );
};

export default ResultsScreen;
