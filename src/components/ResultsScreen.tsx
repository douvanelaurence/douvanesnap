import { motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { RotateCcw, Share2, Plus } from "lucide-react";
import { toast } from "sonner";
import { useDailyLog } from "@/hooks/useDailyLog";
import IngredientsBreakdown from "@/components/IngredientsBreakdown";
import type { InputMethod, NutritionData } from "@/pages/SnapScreen";

const methodBadges: Record<InputMethod, { icon: string; label: string }> = {
  photo: { icon: "📸", label: "Photo" },
  barcode: { icon: "📦", label: "Barcode Scan" },
  voice: { icon: "🎙️", label: "Voice" },
  recipe: { icon: "📋", label: "Recipe" },
  menu: { icon: "🍽️", label: "Menu" },
};

const cuisineBadges: Record<string, { icon: string; label: string; color: string }> = {
  cameroonian: { icon: "🇨🇲", label: "Camerounais", color: "bg-hud-orange/10 text-hud-orange" },
  african: { icon: "🌍", label: "Africain", color: "bg-green-500/10 text-green-400" },
  international: { icon: "🌍", label: "International", color: "bg-hud-blue/10 text-hud-blue" },
};

const ResultsScreen = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { addMeal } = useDailyLog();
  const state = location.state as { data: NutritionData; imageUrl: string; method: InputMethod } | null;

  if (!state) {
    navigate("/");
    return null;
  }

  const { data, imageUrl, method } = state;
  const badge = methodBadges[method] || methodBadges.photo;
  const isMenu = method === "menu" && data.dishes;

  const macros = [
    { label: "Protein", value: data.protein_g, color: "text-hud-orange" },
    { label: "Carbs", value: data.carbs_g, color: "text-hud-blue" },
    { label: "Fat", value: data.fat_g, color: "text-hud-blue-light" },
  ];

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `DaveSnap — ${data.food_name}`,
          text: `${data.food_name}: ${data.calories} kcal | ${data.protein_g}g P, ${data.carbs_g}g C, ${data.fat_g}g F 📸 via DaveSnap`,
        });
      } catch { /* cancelled */ }
    } else {
      toast.info("Share not supported on this device");
    }
  };

  const handleAddDish = (dish: any) => {
    addMeal.mutate({
      food_name: dish.dish_name,
      calories: dish.estimated_calories,
      protein_g: dish.protein_g,
      carbs_g: dish.carbs_g,
      fat_g: dish.fat_g,
      confidence: dish.confidence || "medium",
      notes: "From menu scan",
      image_url: imageUrl,
      input_method: "menu",
      ingredients: null,
    });
    toast.success(`${dish.dish_name} added to log!`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="min-h-screen px-6 py-8 pb-32 flex flex-col gap-5"
    >
      {/* Input method + cuisine badges */}
      <div className="flex justify-center gap-2 flex-wrap">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-hud-card text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider">
          {badge.icon} {badge.label}
        </span>
        {data.cuisine_type && cuisineBadges[data.cuisine_type] && (
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-label font-bold uppercase tracking-wider ${cuisineBadges[data.cuisine_type].color}`}>
            {cuisineBadges[data.cuisine_type].icon} {cuisineBadges[data.cuisine_type].label}
          </span>
        )}
      </div>

      {/* Food image */}
      {imageUrl && (
        <div className="w-full aspect-video rounded-2xl overflow-hidden">
          <img src={imageUrl} alt={data.food_name} className="w-full h-full object-cover" />
        </div>
      )}

      {/* Food name */}
      <div className="text-center">
        <h2 className="font-headline font-bold text-2xl text-hud-text">{data.food_name}</h2>
        {data.local_name && data.local_name !== data.food_name && (
          <p className="text-sm text-hud-text-dim mt-1 font-body italic">{data.local_name}</p>
        )}
      </div>

      {/* Menu dishes view */}
      {isMenu ? (
        <div className="space-y-3">
          <h3 className="font-headline text-sm font-bold text-hud-text-dim uppercase tracking-wider">
            Menu Items — tap to add
          </h3>
          <div className="space-y-2 max-h-[400px] overflow-y-auto">
            {data.dishes?.map((dish: any, i: number) => (
              <motion.button
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => handleAddDish(dish)}
                className="w-full bg-hud-card p-4 rounded-2xl flex items-center justify-between gap-3 active:scale-[0.98] transition-all text-left"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-headline font-bold text-hud-text text-sm truncate">{dish.dish_name}</p>
                  <div className="flex gap-2 mt-1">
                    <span className="text-[10px] font-label text-hud-orange">{dish.protein_g}g P</span>
                    <span className="text-[10px] font-label text-hud-blue">{dish.carbs_g}g C</span>
                    <span className="text-[10px] font-label text-hud-text-dim">{dish.fat_g}g F</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="font-headline font-bold text-hud-blue">{dish.estimated_calories} cal</span>
                  <Plus className="w-4 h-4 text-hud-blue" />
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      ) : (
        <>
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

          {/* Per serving for recipes */}
          {method === "recipe" && data.servings && (
            <div className="text-center bg-hud-card p-3 rounded-2xl">
              <p className="text-hud-text-dim text-xs font-label">
                {data.servings} servings • <span className="text-hud-blue font-bold">{data.calories_per_serving} kcal/serving</span>
              </p>
            </div>
          )}

          {/* Confidence */}
          <div className="flex justify-center">
            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-label font-bold ${
              data.confidence === "high" ? "bg-hud-blue/10 text-hud-blue" : "bg-hud-orange/10 text-hud-orange"
            }`}>
              {data.confidence === "high" ? "✓ High confidence" : "⚠️ Estimated"}
            </span>
          </div>

          {/* Ingredients */}
          {data.ingredients && <IngredientsBreakdown ingredients={data.ingredients} />}

          <p className="text-hud-text-dim text-xs text-center italic">
            Estimates based on visual analysis — portions may vary
          </p>
        </>
      )}

      {/* Actions */}
      <div className="mt-auto pt-4 space-y-3">
        <button onClick={handleShare}
          className="w-full py-3 rounded-2xl border border-hud-outline/30 text-hud-text-dim font-headline font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-hud-card transition-colors active:scale-95">
          <Share2 className="w-4 h-4" /> Share
        </button>
        <button
          onClick={() => navigate("/")}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-hud-blue to-hud-orange text-white font-headline font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95"
        >
          <RotateCcw className="w-5 h-5" />
          Snap Another
        </button>
      </div>
    </motion.div>
  );
};

export default ResultsScreen;
