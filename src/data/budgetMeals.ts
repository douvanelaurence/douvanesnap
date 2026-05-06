export interface BudgetMeal {
  name: string;
  localName: string;
  price_fcfa: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  emoji: string;
  tip: string;
}

// Healthy Cameroonian meals under 1000 FCFA
export const budgetMeals: BudgetMeal[] = [
  { name: "Boiled Plantains + Avocado", localName: "Plantains + Avocat", price_fcfa: 500, calories: 420, protein_g: 6, carbs_g: 65, fat_g: 18, emoji: "🥑", tip: "Healthy fats + slow carbs" },
  { name: "Bean Fritters (3pcs)", localName: "Beignets Haricots", price_fcfa: 300, calories: 320, protein_g: 14, carbs_g: 36, fat_g: 14, emoji: "🧆", tip: "High protein street food" },
  { name: "Akara + Pap", localName: "Akara + Bouillie", price_fcfa: 400, calories: 380, protein_g: 16, carbs_g: 50, fat_g: 12, emoji: "🍲", tip: "Classic balanced breakfast" },
  { name: "Boiled Egg + Bread", localName: "Œuf + Pain", price_fcfa: 350, calories: 340, protein_g: 14, carbs_g: 38, fat_g: 12, emoji: "🥚", tip: "Quick protein boost" },
  { name: "Koki + Plantain", localName: "Koki + Plantain", price_fcfa: 800, calories: 480, protein_g: 22, carbs_g: 60, fat_g: 16, emoji: "🫘", tip: "Plant-based protein meal" },
  { name: "Pepper Soup (Fish)", localName: "Pepper Soup Poisson", price_fcfa: 1000, calories: 280, protein_g: 30, carbs_g: 8, fat_g: 12, emoji: "🌶️", tip: "Low-cal high protein" },
  { name: "Roasted Corn + Pear", localName: "Maïs + Safou", price_fcfa: 300, calories: 310, protein_g: 6, carbs_g: 45, fat_g: 12, emoji: "🌽", tip: "Seasonal & filling" },
  { name: "Boiled Yam + Tomato Sauce", localName: "Igname + Sauce Tomate", price_fcfa: 700, calories: 460, protein_g: 14, carbs_g: 75, fat_g: 10, emoji: "🍠", tip: "Energy packed" },
  { name: "Sanga (Corn & Beans)", localName: "Sanga", price_fcfa: 600, calories: 380, protein_g: 18, carbs_g: 56, fat_g: 8, emoji: "🫕", tip: "Complete protein combo" },
  { name: "Grilled Fish (small) + Plantain", localName: "Poisson Braisé + Plantain", price_fcfa: 1000, calories: 480, protein_g: 30, carbs_g: 50, fat_g: 14, emoji: "🐟", tip: "Lean protein + slow carbs" },
  { name: "Bobolo + Smoked Fish", localName: "Bobolo + Poisson Fumé", price_fcfa: 800, calories: 420, protein_g: 22, carbs_g: 55, fat_g: 10, emoji: "🐠", tip: "Traditional & nutritious" },
  { name: "Avocado Salad", localName: "Salade d'Avocat", price_fcfa: 500, calories: 290, protein_g: 5, carbs_g: 14, fat_g: 24, emoji: "🥗", tip: "Heart-healthy fats" },
  { name: "Suya Skewer (1pc)", localName: "Suya", price_fcfa: 500, calories: 220, protein_g: 26, carbs_g: 4, fat_g: 11, emoji: "🍢", tip: "Lean street protein" },
  { name: "Boiled Cassava + Groundnut", localName: "Manioc + Arachides", price_fcfa: 400, calories: 410, protein_g: 12, carbs_g: 60, fat_g: 14, emoji: "🥜", tip: "Cheap & filling" },
  { name: "Moin Moin (1pc)", localName: "Moin Moin", price_fcfa: 300, calories: 290, protein_g: 16, carbs_g: 28, fat_g: 12, emoji: "🫘", tip: "Steamed, no oil" },
  { name: "Boiled Plantain + Beans", localName: "Plantain + Haricots", price_fcfa: 700, calories: 480, protein_g: 22, carbs_g: 75, fat_g: 8, emoji: "🍌", tip: "Full balanced plate" },
  { name: "Banana + Peanuts", localName: "Banane + Arachides", price_fcfa: 200, calories: 280, protein_g: 8, carbs_g: 35, fat_g: 14, emoji: "🍌", tip: "Snack on the go" },
  { name: "Pap + Banana", localName: "Bouillie + Banane", price_fcfa: 300, calories: 310, protein_g: 6, carbs_g: 60, fat_g: 4, emoji: "🥣", tip: "Light breakfast" },
  { name: "Soya + Bread", localName: "Soya + Pain", price_fcfa: 600, calories: 420, protein_g: 24, carbs_g: 42, fat_g: 16, emoji: "🥖", tip: "Quick protein meal" },
  { name: "Spinach Stew + Rice (small)", localName: "Sauce Épinard + Riz", price_fcfa: 1000, calories: 450, protein_g: 18, carbs_g: 65, fat_g: 12, emoji: "🥬", tip: "Veggies & energy" },
];
