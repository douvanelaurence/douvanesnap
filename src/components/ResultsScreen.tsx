import { localizedErrorText } from "@/lib/localizedErrors";
import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { RotateCcw, Share2, Plus, Loader2, Send, Pencil, Check } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useDailyLog } from "@/hooks/useDailyLog";
import IngredientsBreakdown from "@/components/IngredientsBreakdown";
import type { InputMethod, NutritionData } from "@/pages/SnapScreen";
import { trackEvent } from "@/lib/analytics";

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
  useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { addMeal } = useDailyLog();
  const locState = location.state as { data: NutritionData; imageUrl: string; method: InputMethod } | null;

  const [data, setData] = useState<NutritionData | null>(locState?.data ?? null);
  const [showCorrection, setShowCorrection] = useState(false);
  const [correctionName, setCorrectionName] = useState("");
  const [isReanalyzing, setIsReanalyzing] = useState(false);
  const [portion, setPortion] = useState<"S" | "M" | "L">("M");
  const [editingCalories, setEditingCalories] = useState(false);
  const [calorieOverride, setCalorieOverride] = useState<number | null>(null);

  if (!locState || !data) {
    navigate("/");
    return null;
  }

  const { imageUrl, method } = locState;
  const badge = methodBadges[method] || methodBadges.photo;
  const isMenu = method === "menu" && data.dishes;
  const showFallbackBanner = data.confidence === "low" && data.cuisine_type !== "cameroonian" && !isMenu;

  const portionMultiplier = portion === "S" ? 0.7 : portion === "L" ? 1.3 : 1.0;

  const adjusted = useMemo(() => {
    const baseCal = calorieOverride ?? Math.round(data.calories * portionMultiplier);
    const ratio = data.calories > 0 ? baseCal / data.calories : portionMultiplier;
    return {
      calories: baseCal,
      protein_g: +(data.protein_g * ratio).toFixed(1),
      carbs_g: +(data.carbs_g * ratio).toFixed(1),
      fat_g: +(data.fat_g * ratio).toFixed(1),
    };
  }, [data, portion, portionMultiplier, calorieOverride]);

  const macros = [
    { label: "Protein", value: adjusted.protein_g, color: "text-hud-orange" },
    { label: "Carbs", value: adjusted.carbs_g, color: "text-hud-blue" },
    { label: "Fat", value: adjusted.fat_g, color: "text-hud-blue-light" },
  ];

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `DaveSnap — ${data.food_name}`,
          text: `${data.food_name}: ${data.calories} kcal | ${data.protein_g}g P, ${data.carbs_g}g C, ${data.fat_g}g F 📸 via DaveSnap`,
        });
        trackEvent("meal_shared", { food_name: data.food_name, calories: data.calories });
      } catch { /* cancelled */ }
    } else {
      toast.info(tr("Share not supported on this device"));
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
    toast.success(tr("{{name}} added to log!", { name: dish.dish_name }));
  };

  const handleReanalyze = async () => {
    if (!correctionName.trim()) return;
    setIsReanalyzing(true);
    try {
      const fnName = imageUrl ? "analyze-food" : "analyze-voice";
      const body = imageUrl
        ? { image: imageUrl, correction: correctionName.trim() }
        : { text: `The dish is ${correctionName.trim()}, a Cameroonian dish`, correction: correctionName.trim() };

      const { data: newData, error } = await supabase.functions.invoke(fnName, { body });
      if (error) throw error;
      if (newData?.error) throw new Error(newData.error);

      setData(newData as NutritionData);
      setShowCorrection(false);
      setCorrectionName("");
      toast.success(tr("Re-analyzed as Cameroonian dish! 🇨🇲"));
    } catch (err: any) {
      toast.error(localizedErrorText(err.message, "Failed to re-analyze"));
    } finally {
      setIsReanalyzing(false);
    }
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
          {badge.icon} {tr(badge.label)}
        </span>
        {data.cuisine_type && cuisineBadges[data.cuisine_type] && (
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-label font-bold uppercase tracking-wider ${cuisineBadges[data.cuisine_type].color}`}>
            {cuisineBadges[data.cuisine_type].icon} {tr(cuisineBadges[data.cuisine_type].label)}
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

      {/* "Not recognized?" fallback banner */}
      {showFallbackBanner && (
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="rounded-2xl overflow-hidden"
          >
            {!showCorrection ? (
              <button
                onClick={() => setShowCorrection(true)}
                className="w-full bg-hud-orange/10 border border-hud-orange/20 p-4 rounded-2xl text-center active:scale-[0.98] transition-all"
              >
                <p className="text-sm font-headline font-bold text-hud-orange">
                   {tr("Is this a Cameroonian dish? Tell us! 🇨🇲")} </p>
                <p className="text-xs text-hud-text-dim mt-1"> {tr("Tap to correct the dish name for better accuracy")} </p>
              </button>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-hud-card border border-hud-orange/20 p-4 rounded-2xl space-y-3"
              >
                <p className="text-xs font-label font-bold text-hud-orange uppercase tracking-wider">
                   {tr("🇨🇲 What's this dish called?")} </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={correctionName}
                    onChange={(e) => setCorrectionName(e.target.value)}
                    placeholder={tr("e.g. Ndolé, Poulet DG, Eru...")}
                    className="flex-1 px-4 py-3 bg-hud-card-high rounded-xl text-sm text-hud-text placeholder:text-hud-text-dim font-body focus:outline-none focus:ring-2 focus:ring-hud-orange/50"
                    disabled={isReanalyzing}
                    onKeyDown={(e) => e.key === "Enter" && handleReanalyze()}
                  />
                  <button
                    onClick={handleReanalyze}
                    disabled={isReanalyzing || !correctionName.trim()}
                    className="px-4 py-3 bg-hud-orange text-white rounded-xl font-bold text-sm active:scale-95 transition-all disabled:opacity-50 flex items-center gap-1"
                  >
                    {isReanalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </button>
                </div>
                <button onClick={() => setShowCorrection(false)} className="text-xs text-hud-text-dim hover:text-hud-text">
                   {tr("Cancel")} </button>
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      )}

      {/* Menu dishes view */}
      {isMenu ? (
        <div className="space-y-3">
          <h3 className="font-headline text-sm font-bold text-hud-text-dim uppercase tracking-wider">
             {tr("Menu Items — tap to add")} </h3>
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
                    <span className="text-[10px] font-label text-hud-orange">{dish.protein_g} {tr("g P")} </span>
                    <span className="text-[10px] font-label text-hud-blue">{dish.carbs_g} {tr("g C")} </span>
                    <span className="text-[10px] font-label text-hud-text-dim">{dish.fat_g} {tr("g F")} </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="font-headline font-bold text-hud-blue">{dish.estimated_calories}  {tr("cal")} </span>
                  <Plus className="w-4 h-4 text-hud-blue" />
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Calories (editable) */}
          <div className="text-center">
            {editingCalories ? (
              <div className="flex items-center justify-center gap-2">
                <input
                  type="number"
                  autoFocus
                  defaultValue={adjusted.calories}
                  onBlur={(e) => {
                    const v = parseInt(e.target.value);
                    if (!isNaN(v) && v > 0) setCalorieOverride(v);
                    setEditingCalories(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                  }}
                  className="w-40 text-center text-6xl font-headline font-bold bg-hud-card-high text-hud-text rounded-2xl outline-none focus:ring-2 focus:ring-hud-blue/50 px-2"
                />
                <button
                  onClick={() => setEditingCalories(false)}
                  className="w-10 h-10 rounded-full bg-hud-blue text-white flex items-center justify-center"
                >
                  <Check className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setEditingCalories(true)}
                className="inline-flex items-center gap-2 group"
                aria-label={tr("Edit calories manually")}
              >
                <motion.p
                  key={adjusted.calories}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring" }}
                  className="text-7xl font-headline font-bold text-gradient-hud"
                >
                  {adjusted.calories}
                </motion.p>
                <Pencil className="w-4 h-4 text-hud-text-dim group-hover:text-hud-blue transition-colors" />
              </button>
            )}
            <p className="text-hud-text-dim text-sm mt-1 font-label uppercase tracking-wider"> {tr("calories")} </p>
          </div>

          {/* Portion size selector */}
          <div className="space-y-2">
            <p className="text-center text-[10px] font-label font-bold uppercase tracking-wider text-hud-text-dim">
               {tr("Portion Size")} </p>
            <div className="flex gap-2 justify-center">
              {([
                { v: "S", label: "Small", mult: "×0.7" },
                { v: "M", label: "Normal", mult: "×1.0" },
                { v: "L", label: "Large", mult: "×1.3" },
              ] as const).map((p) => (
                <button
                  key={p.v}
                  onClick={() => {
                    setPortion(p.v);
                    setCalorieOverride(null);
                  }}
                  className={`flex-1 max-w-[100px] py-2.5 rounded-2xl font-label text-xs font-bold transition-all flex flex-col items-center gap-0.5 ${
                    portion === p.v
                      ? "bg-gradient-to-br from-hud-blue to-hud-orange text-white shadow-lg"
                      : "bg-hud-card text-hud-text-dim hover:bg-hud-card-high"
                  }`}
                >
                  <span>{tr(p.label)}</span>
                  <span className="text-[9px] opacity-80">{p.mult}</span>
                </button>
              ))}
            </div>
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
                <span className={`text-2xl font-headline font-bold ${macro.color}`}>{macro.value} {tr("g")} </span>
                <span className="text-xs text-hud-text-dim font-label">{tr(macro.label)}</span>
              </motion.div>
            ))}
          </div>

          {/* Per serving for recipes */}
          {method === "recipe" && data.servings && (
            <div className="text-center bg-hud-card p-3 rounded-2xl">
              <p className="text-hud-text-dim text-xs font-label">
                {data.servings}  {tr("servings •")} <span className="text-hud-blue font-bold">{data.calories_per_serving}  {tr("kcal/serving")} </span>
              </p>
            </div>
          )}

          {/* Confidence */}
          <div className="flex justify-center">
            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-label font-bold ${
              data.confidence === "high" ? "bg-hud-blue/10 text-hud-blue" : "bg-hud-orange/10 text-hud-orange"
            }`}>
              {data.confidence === "high" ? tr("✓ High confidence") : tr("⚠️ Estimated")}
            </span>
          </div>

          {/* Ingredients */}
          {data.ingredients && <IngredientsBreakdown ingredients={data.ingredients} />}

          <p className="text-hud-text-dim text-xs text-center italic">
             {tr("Estimates based on visual analysis — portions may vary")} </p>
        </>
      )}

      {/* Actions */}
      <div className="mt-auto pt-4 space-y-3">
        <button onClick={handleShare}
          className="w-full py-3 rounded-2xl border border-hud-outline/30 text-hud-text-dim font-headline font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-hud-card transition-colors active:scale-95">
          <Share2 className="w-4 h-4" />  {tr("Share")} </button>
        <button
          onClick={() => navigate("/")}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-hud-blue to-hud-orange text-white font-headline font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95"
        >
          <RotateCcw className="w-5 h-5" />
           {tr("Snap Another")} </button>
      </div>
    </motion.div>
  );
};

export default ResultsScreen;
