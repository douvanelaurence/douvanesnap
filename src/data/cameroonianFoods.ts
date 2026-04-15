export interface CameroonianFood {
  name: string;
  localName: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  region: string;
  ingredients: string[];
  emoji: string;
}

export const cameroonianFoods: CameroonianFood[] = [
  { name: "Bitter Leaf Stew", localName: "Ndolé", calories: 450, protein_g: 28, carbs_g: 18, fat_g: 30, region: "Littoral", ingredients: ["Bitter leaves", "Peanuts", "Meat/shrimp", "Palm oil", "Crayfish"], emoji: "🥬" },
  { name: "Steamed Bean Cake", localName: "Koki", calories: 380, protein_g: 22, carbs_g: 35, fat_g: 18, region: "Centre", ingredients: ["Black-eyed peas", "Palm oil", "Spinach", "Crayfish"], emoji: "🫘" },
  { name: "Wild Spinach Stew", localName: "Okok", calories: 320, protein_g: 15, carbs_g: 20, fat_g: 22, region: "Centre", ingredients: ["Wild spinach", "Peanuts", "Palm oil", "Crayfish"], emoji: "🥗" },
  { name: "Waterleaf & Okok Stew", localName: "Eru", calories: 410, protein_g: 25, carbs_g: 12, fat_g: 32, region: "Sud-Ouest", ingredients: ["Waterleaf", "Okok leaves", "Palm oil", "Crayfish", "Cow skin"], emoji: "🍲" },
  { name: "Black Spiced Fish Stew", localName: "Mbongo Tchobi", calories: 350, protein_g: 32, carbs_g: 10, fat_g: 20, region: "Littoral", ingredients: ["Fish", "Mbongo spice", "Onions", "Tomatoes"], emoji: "🐟" },
  { name: "Director General Chicken", localName: "Poulet DG", calories: 620, protein_g: 38, carbs_g: 42, fat_g: 32, region: "Centre", ingredients: ["Chicken", "Plantains", "Vegetables", "Tomatoes", "Spices"], emoji: "🍗" },
  { name: "Plantain & Goat Stew", localName: "Kondre", calories: 480, protein_g: 30, carbs_g: 45, fat_g: 20, region: "Ouest", ingredients: ["Plantains", "Goat meat", "Palm oil", "Spices"], emoji: "🍌" },
  { name: "Fermented Corn Paste", localName: "Fufu Corn", calories: 280, protein_g: 5, carbs_g: 62, fat_g: 2, region: "Nord-Ouest", ingredients: ["Corn flour", "Water"], emoji: "🌽" },
  { name: "Fermented Cassava Stick", localName: "Bobolo", calories: 220, protein_g: 2, carbs_g: 52, fat_g: 1, region: "Centre", ingredients: ["Cassava", "Banana leaves"], emoji: "🫓" },
  { name: "Bean Fritters", localName: "Beignets Haricots", calories: 310, protein_g: 14, carbs_g: 35, fat_g: 14, region: "Centre", ingredients: ["Black-eyed peas", "Onions", "Oil"], emoji: "🧆" },
  { name: "Corn & Bean Mix", localName: "Sanga", calories: 360, protein_g: 18, carbs_g: 55, fat_g: 8, region: "Ouest", ingredients: ["Corn", "Beans", "Palm oil"], emoji: "🫕" },
  { name: "Boiled Plantains", localName: "Plantains Bouillies", calories: 220, protein_g: 3, carbs_g: 55, fat_g: 1, region: "All regions", ingredients: ["Plantains"], emoji: "🍌" },
  { name: "Fried Plantains", localName: "Plantains Frites", calories: 350, protein_g: 3, carbs_g: 50, fat_g: 16, region: "All regions", ingredients: ["Plantains", "Oil"], emoji: "🍟" },
  { name: "Yellow Soup with Taro", localName: "Achu Soup", calories: 520, protein_g: 20, carbs_g: 48, fat_g: 28, region: "Nord-Ouest", ingredients: ["Taro", "Limestone", "Palm oil", "Meat", "Spices"], emoji: "🥣" },
  { name: "Viscous Traditional Soup", localName: "Nkui", calories: 290, protein_g: 12, carbs_g: 35, fat_g: 12, region: "Ouest", ingredients: ["Nkui bark", "Vegetables", "Meat", "Spices"], emoji: "🫗" },
  { name: "Spiced Meat Broth", localName: "Pepper Soup", calories: 250, protein_g: 28, carbs_g: 8, fat_g: 12, region: "All regions", ingredients: ["Meat/fish", "Pepper", "Onions", "Ginger", "Garlic"], emoji: "🌶️" },
  { name: "Fried Dough Balls", localName: "Puff Puff", calories: 280, protein_g: 5, carbs_g: 42, fat_g: 10, region: "All regions", ingredients: ["Flour", "Sugar", "Yeast", "Oil"], emoji: "🍩" },
  { name: "Cassava Sticks", localName: "Miondo", calories: 210, protein_g: 1, carbs_g: 50, fat_g: 1, region: "Littoral", ingredients: ["Cassava"], emoji: "🥖" },
  { name: "Cocoyam & Crayfish Dish", localName: "Kwacoco Bible", calories: 390, protein_g: 15, carbs_g: 45, fat_g: 18, region: "Sud-Ouest", ingredients: ["Cocoyam", "Crayfish", "Palm oil", "Spinach"], emoji: "🥘" },
  { name: "Melon Seed Soup", localName: "Egusi Soup", calories: 480, protein_g: 22, carbs_g: 15, fat_g: 38, region: "Sud-Ouest", ingredients: ["Melon seeds", "Spinach", "Palm oil", "Meat", "Crayfish"], emoji: "🍈" },
  { name: "Palm Nut Soup", localName: "Ofe Akwu", calories: 520, protein_g: 20, carbs_g: 18, fat_g: 42, region: "Sud-Ouest", ingredients: ["Palm nuts", "Meat", "Crayfish", "Spices"], emoji: "🌴" },
];
