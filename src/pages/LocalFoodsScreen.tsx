import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { motion } from "framer-motion";
import { Search, ArrowLeft, Plus, MapPin } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { cameroonianFoods, type CameroonianFood } from "@/data/cameroonianFoods";
import { useDailyLog } from "@/hooks/useDailyLog";
import { toast } from "sonner";

const LocalFoodsScreen = () => {
  useTranslation();
  const navigate = useNavigate();
  const { addMeal } = useDailyLog();
  const [search, setSearch] = useState("");

  const filtered = cameroonianFoods.filter(
    (f) =>
      f.name.toLowerCase().includes(search.toLowerCase()) ||
      f.localName.toLowerCase().includes(search.toLowerCase()) ||
      f.region.toLowerCase().includes(search.toLowerCase()) ||
      f.ingredients.some((i) => i.toLowerCase().includes(search.toLowerCase()))
  );

  const handleAdd = (food: CameroonianFood) => {
    addMeal.mutate({
      food_name: food.localName !== food.name ? `${food.localName} (${food.name})` : food.name,
      calories: food.calories,
      protein_g: food.protein_g,
      carbs_g: food.carbs_g,
      fat_g: food.fat_g,
      confidence: "high",
      notes: `Traditional Cameroonian dish from ${food.region}`,
      image_url: "",
      input_method: "photo",
      ingredients: food.ingredients.map((i) => ({ name: i, quantity: "standard", calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 })),
    });
    toast.success(tr("{{name}} added to your log! 🇨🇲", { name: food.localName }));
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="min-h-screen pb-32">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-hud-bg/80 backdrop-blur-xl px-4 pt-4 pb-3">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-full bg-hud-card flex items-center justify-center">
            <ArrowLeft className="w-5 h-5 text-hud-text" />
          </button>
          <h1 className="text-xl font-bold font-headline text-hud-text"> {tr("🇨🇲 Local Foods")} </h1>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-hud-text-dim" />
          <input
            type="text"
            placeholder={tr("Search dishes, ingredients, regions...")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-hud-card rounded-2xl text-sm text-hud-text placeholder:text-hud-text-dim font-body focus:outline-none focus:ring-2 focus:ring-hud-blue/50"
          />
        </div>
      </div>

      {/* Food list */}
      <div className="px-4 pt-2 space-y-3">
        {filtered.map((food, i) => (
          <motion.div
            key={food.localName}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
            className="bg-hud-card rounded-2xl p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-2xl">{food.emoji}</span>
                  <div>
                    <p className="font-headline font-bold text-hud-text text-sm">{food.localName}</p>
                    {food.localName !== food.name && (
                      <p className="text-xs text-hud-text-dim">{food.name}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 mt-1">
                  <MapPin className="w-3 h-3 text-hud-text-dim" />
                  <span className="text-[10px] text-hud-text-dim font-label">{food.region}</span>
                </div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {food.ingredients.slice(0, 4).map((ing) => (
                    <span key={ing} className="px-2 py-0.5 bg-hud-card-high rounded-full text-[10px] text-hud-text-dim font-label">
                      {ing}
                    </span>
                  ))}
                  {food.ingredients.length > 4 && (
                    <span className="px-2 py-0.5 text-[10px] text-hud-text-dim">+{food.ingredients.length - 4}</span>
                  )}
                </div>
              </div>
              <div className="flex flex-col items-end gap-2 flex-shrink-0">
                <div className="text-right">
                  <span className="font-headline font-bold text-hud-blue text-lg">{food.calories}</span>
                  <span className="text-[10px] text-hud-text-dim ml-1">kcal</span>
                </div>
                <div className="flex gap-2 text-[10px] font-label">
                  <span className="text-hud-orange">{food.protein_g} {tr("g P")} </span>
                  <span className="text-hud-blue">{food.carbs_g} {tr("g C")} </span>
                  <span className="text-hud-text-dim">{food.fat_g} {tr("g F")} </span>
                </div>
                <button
                  onClick={() => handleAdd(food)}
                  className="mt-1 flex items-center gap-1 px-3 py-1.5 bg-hud-blue/10 hover:bg-hud-blue/20 rounded-full text-hud-blue text-xs font-bold transition-colors active:scale-95"
                >
                  <Plus className="w-3 h-3" />  {tr("Add")} </button>
              </div>
            </div>
          </motion.div>
        ))}

        {filtered.length === 0 && (
          <div className="text-center py-12">
            <p className="text-hud-text-dim text-sm"> {tr("No dishes found for \"")} {search}"</p>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default LocalFoodsScreen;
