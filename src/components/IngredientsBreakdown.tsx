import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";

interface Ingredient {
  name: string;
  quantity?: string;
  calories?: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
}

interface Props {
  ingredients: Ingredient[];
}

const IngredientsBreakdown = ({ ingredients }: Props) => {
  useTranslation();
  if (!ingredients || ingredients.length === 0) return null;

  return (
    <div className="w-full space-y-3">
      <h3 className="font-headline text-sm font-bold text-hud-text-dim uppercase tracking-wider">
         {tr("Ingredients detected")} </h3>
      <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
        {ingredients.map((ing, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 * i }}
            className="bg-hud-card p-3 rounded-2xl flex items-center justify-between gap-3"
          >
            <div className="flex-1 min-w-0">
              <p className="font-headline font-bold text-hud-text text-sm truncate">{ing.name}</p>
              {ing.quantity && (
                <p className="text-xs text-hud-orange font-label">{ing.quantity}</p>
              )}
            </div>
            <div className="flex gap-2 flex-shrink-0">
              {ing.calories != null && (
                <span className="text-[10px] font-label font-bold text-hud-blue px-2 py-0.5 rounded-full bg-hud-blue/10">
                  {ing.calories}  {tr("cal")} </span>
              )}
              {ing.protein_g != null && (
                <span className="text-[10px] font-label font-bold text-hud-orange px-2 py-0.5 rounded-full bg-hud-orange/10">
                  {ing.protein_g} {tr("g P")} </span>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default IngredientsBreakdown;
