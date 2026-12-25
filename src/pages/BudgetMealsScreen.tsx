import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Plus, Search, Wallet, WifiOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { budgetMeals, type BudgetMeal } from "@/data/budgetMeals";
import { useDailyLog } from "@/hooks/useDailyLog";
import { useOfflineSync } from "@/hooks/useOfflineSync";
import { toast } from "sonner";

const CACHE_KEY = "davesnap_budget_meals_cache_v1";
const PREFS_KEY = "davesnap_budget_meals_prefs_v1";

interface Prefs {
  search: string;
  maxPrice: number;
}

function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) return { search: "", maxPrice: 1000, ...JSON.parse(raw) };
  } catch {}
  return { search: "", maxPrice: 1000 };
}

function loadCachedMeals(): BudgetMeal[] {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return budgetMeals;
}

const BudgetMealsScreen = () => {
  useTranslation();
  const navigate = useNavigate();
  const { addMeal } = useDailyLog();
  const { isOnline, addToQueue } = useOfflineSync();

  // Hydrate immediately from cache (or bundled fallback) — no loading state.
  const [meals] = useState<BudgetMeal[]>(() => loadCachedMeals());
  const [prefs, setPrefs] = useState<Prefs>(() => loadPrefs());
  const { search, maxPrice } = prefs;

  // Refresh cache with the latest bundled list on every mount.
  useEffect(() => {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(budgetMeals));
    } catch {}
  }, []);

  // Persist user preferences (search + budget) for instant offline reload.
  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {}
  }, [prefs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return meals
      .filter((m) => m.price_fcfa <= maxPrice)
      .filter(
        (m) =>
          !q ||
          m.name.toLowerCase().includes(q) ||
          m.localName.toLowerCase().includes(q)
      )
      .sort((a, b) => a.price_fcfa - b.price_fcfa);
  }, [meals, search, maxPrice]);

  const handleAdd = (m: BudgetMeal) => {
    const payload = {
      food_name: `${m.localName} (${m.name})`,
      calories: m.calories,
      protein_g: m.protein_g,
      carbs_g: m.carbs_g,
      fat_g: m.fat_g,
      confidence: "high",
      notes: `Budget meal · ${m.price_fcfa} FCFA`,
      image_url: "",
      input_method: "photo",
    };

    if (!isOnline) {
      addToQueue({ ...payload, ingredients: undefined });
      toast.success(tr("{{name}} queued · syncs when online", { name: m.localName }));
      return;
    }

    addMeal.mutate(payload);
    toast.success(tr("{{name}} added! 💰", { name: m.localName }));
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-h-screen pb-32">
      <div className="sticky top-0 z-30 bg-hud-bg/80 backdrop-blur-xl px-4 pt-4 pb-3">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-full bg-hud-card flex items-center justify-center">
            <ArrowLeft className="w-5 h-5 text-hud-text" />
          </button>
          <h1 className="text-xl font-bold font-headline text-hud-text"> {tr("💰 Budget Meals")} </h1>
          {!isOnline && (
            <span className="ml-auto flex items-center gap-1 px-2 py-1 rounded-full bg-hud-orange/15 text-hud-orange text-[10px] font-label font-bold">
              <WifiOff className="w-3 h-3" />  {tr("Offline")} </span>
          )}
        </div>

        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-hud-text-dim" />
          <input
            type="text"
            placeholder={tr("Search budget meals...")}
            value={search}
            onChange={(e) => setPrefs((p) => ({ ...p, search: e.target.value }))}
            className="w-full pl-10 pr-4 py-3 bg-hud-card rounded-2xl text-sm text-hud-text placeholder:text-hud-text-dim font-body focus:outline-none focus:ring-2 focus:ring-hud-orange/50"
          />
        </div>

        <div className="flex items-center justify-between bg-hud-card rounded-2xl px-4 py-2">
          <div className="flex items-center gap-2">
            <Wallet className="w-4 h-4 text-hud-orange" />
            <span className="text-xs font-label text-hud-text-dim"> {tr("Max budget")} </span>
          </div>
          <span className="text-sm font-headline font-bold text-hud-orange">{maxPrice} FCFA</span>
        </div>
        <input
          type="range"
          min={200}
          max={1000}
          step={100}
          value={maxPrice}
          onChange={(e) => setPrefs((p) => ({ ...p, maxPrice: parseInt(e.target.value) }))}
          className="w-full mt-2 accent-hud-orange"
        />
      </div>

      <div className="px-4 pt-2 space-y-3">
        {filtered.map((m, i) => (
          <motion.div
            key={m.localName}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i * 0.03, 0.3) }}
            className="bg-hud-card rounded-2xl p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-2xl">{m.emoji}</span>
                  <div>
                    <p className="font-headline font-bold text-hud-text text-sm">{m.localName}</p>
                    <p className="text-xs text-hud-text-dim">{m.name}</p>
                  </div>
                </div>
                <p className="text-[11px] text-hud-text-dim font-body italic mt-2">💡 {tr(m.tip)}</p>
                <div className="flex gap-2 mt-2 text-[10px] font-label">
                  <span className="text-hud-orange">{m.protein_g} {tr("g P")} </span>
                  <span className="text-hud-blue">{m.carbs_g} {tr("g C")} </span>
                  <span className="text-hud-text-dim">{m.fat_g} {tr("g F")} </span>
                </div>
              </div>
              <div className="flex flex-col items-end gap-2 flex-shrink-0">
                <span className="px-2 py-1 rounded-full bg-hud-orange/10 text-hud-orange text-[11px] font-headline font-bold">
                  {m.price_fcfa} FCFA
                </span>
                <div className="text-right">
                  <span className="font-headline font-bold text-hud-blue text-base">{m.calories}</span>
                  <span className="text-[10px] text-hud-text-dim ml-1">kcal</span>
                </div>
                <button
                  onClick={() => handleAdd(m)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-hud-blue/10 hover:bg-hud-blue/20 rounded-full text-hud-blue text-xs font-bold transition-colors active:scale-95"
                >
                  <Plus className="w-3 h-3" />  {tr("Add")} </button>
              </div>
            </div>
          </motion.div>
        ))}

        {filtered.length === 0 && (
          <div className="text-center py-12">
            <p className="text-hud-text-dim text-sm"> {tr("No meals match your filter")} </p>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default BudgetMealsScreen;
