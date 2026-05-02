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
  { name: "Grilled Fish", localName: "Poisson Braisé", calories: 320, protein_g: 38, carbs_g: 4, fat_g: 16, region: "Littoral", ingredients: ["Fish", "Garlic", "Ginger", "Pepper", "Oil"], emoji: "🐠" },
  { name: "Grilled Chicken", localName: "Poulet Braisé", calories: 410, protein_g: 42, carbs_g: 6, fat_g: 22, region: "All regions", ingredients: ["Chicken", "Garlic", "Ginger", "Spices"], emoji: "🍖" },
  { name: "Grilled Beef Skewers", localName: "Soya", calories: 280, protein_g: 32, carbs_g: 4, fat_g: 14, region: "Nord", ingredients: ["Beef", "Peanut powder", "Pepper", "Spices"], emoji: "🍢" },
  { name: "Beef & Peanut Stew", localName: "Mafé", calories: 540, protein_g: 30, carbs_g: 28, fat_g: 32, region: "Nord", ingredients: ["Beef", "Peanut butter", "Tomatoes", "Onions"], emoji: "🥜" },
  { name: "Jollof Rice", localName: "Riz Jollof", calories: 420, protein_g: 12, carbs_g: 65, fat_g: 12, region: "All regions", ingredients: ["Rice", "Tomatoes", "Onions", "Spices", "Oil"], emoji: "🍚" },
  { name: "Fried Rice", localName: "Riz Sauté", calories: 450, protein_g: 14, carbs_g: 60, fat_g: 16, region: "All regions", ingredients: ["Rice", "Vegetables", "Egg", "Oil", "Soy sauce"], emoji: "🍛" },
  { name: "Coconut Rice", localName: "Riz au Coco", calories: 480, protein_g: 8, carbs_g: 62, fat_g: 22, region: "Littoral", ingredients: ["Rice", "Coconut milk", "Spices"], emoji: "🥥" },
  { name: "Roasted Plantains", localName: "Plantains Braisés", calories: 240, protein_g: 2, carbs_g: 58, fat_g: 1, region: "All regions", ingredients: ["Plantains"], emoji: "🍌" },
  { name: "Plantain Chips", localName: "Chips Plantain", calories: 380, protein_g: 2, carbs_g: 52, fat_g: 18, region: "All regions", ingredients: ["Plantains", "Oil", "Salt"], emoji: "🥔" },
  { name: "Spicy Fish & Plantain", localName: "Mbongo & Plantain", calories: 510, protein_g: 30, carbs_g: 52, fat_g: 22, region: "Littoral", ingredients: ["Fish", "Plantains", "Mbongo spice"], emoji: "🐟" },
  { name: "Cocoyam Pottage", localName: "Taro Bouilli", calories: 260, protein_g: 4, carbs_g: 58, fat_g: 1, region: "Sud-Ouest", ingredients: ["Cocoyam"], emoji: "🥔" },
  { name: "Fish Roll", localName: "Fish Roll", calories: 220, protein_g: 10, carbs_g: 22, fat_g: 12, region: "All regions", ingredients: ["Flour", "Fish", "Spices", "Oil"], emoji: "🥟" },
  { name: "Meat Pie", localName: "Pâté à la Viande", calories: 320, protein_g: 12, carbs_g: 32, fat_g: 16, region: "All regions", ingredients: ["Flour", "Beef", "Carrots", "Potatoes"], emoji: "🥧" },
  { name: "Chin Chin", localName: "Chin Chin", calories: 410, protein_g: 6, carbs_g: 58, fat_g: 18, region: "All regions", ingredients: ["Flour", "Sugar", "Butter", "Eggs"], emoji: "🍪" },
  { name: "Banana Cake", localName: "Gâteau Banane", calories: 380, protein_g: 5, carbs_g: 55, fat_g: 16, region: "All regions", ingredients: ["Bananas", "Flour", "Sugar", "Eggs"], emoji: "🍰" },
  { name: "Avocado Salad", localName: "Salade d'Avocat", calories: 280, protein_g: 4, carbs_g: 14, fat_g: 24, region: "All regions", ingredients: ["Avocado", "Tomatoes", "Onions", "Lime"], emoji: "🥑" },
  { name: "Cassava Leaves", localName: "Feuilles de Manioc", calories: 320, protein_g: 14, carbs_g: 18, fat_g: 22, region: "Centre", ingredients: ["Cassava leaves", "Palm oil", "Fish", "Spices"], emoji: "🌿" },
  { name: "Smoked Fish Stew", localName: "Sauce Poisson Fumé", calories: 380, protein_g: 30, carbs_g: 14, fat_g: 22, region: "Littoral", ingredients: ["Smoked fish", "Tomatoes", "Onions", "Palm oil"], emoji: "🐟" },
  { name: "Tomato Stew", localName: "Sauce Tomate", calories: 280, protein_g: 18, carbs_g: 16, fat_g: 16, region: "All regions", ingredients: ["Tomatoes", "Meat", "Onions", "Oil"], emoji: "🍅" },
  { name: "Groundnut Soup", localName: "Sauce Arachide", calories: 510, protein_g: 22, carbs_g: 18, fat_g: 38, region: "All regions", ingredients: ["Peanut butter", "Meat", "Tomatoes", "Spices"], emoji: "🥜" },
  { name: "Okra Soup", localName: "Sauce Gombo", calories: 320, protein_g: 18, carbs_g: 16, fat_g: 20, region: "All regions", ingredients: ["Okra", "Meat", "Crayfish", "Palm oil"], emoji: "🌶️" },
  { name: "Spinach Stew", localName: "Sauce Épinard", calories: 290, protein_g: 16, carbs_g: 14, fat_g: 18, region: "All regions", ingredients: ["Spinach", "Meat", "Tomatoes", "Oil"], emoji: "🥬" },
  { name: "Yam Pottage", localName: "Igname Pilée", calories: 320, protein_g: 4, carbs_g: 72, fat_g: 1, region: "All regions", ingredients: ["Yam"], emoji: "🍠" },
  { name: "Boiled Yam", localName: "Igname Bouillie", calories: 280, protein_g: 4, carbs_g: 65, fat_g: 1, region: "All regions", ingredients: ["Yam"], emoji: "🍠" },
  { name: "Suya", localName: "Suya", calories: 320, protein_g: 36, carbs_g: 6, fat_g: 16, region: "Nord", ingredients: ["Beef", "Suya spice", "Peanut powder"], emoji: "🥩" },
  { name: "Bean Pudding", localName: "Moin Moin", calories: 290, protein_g: 16, carbs_g: 28, fat_g: 12, region: "All regions", ingredients: ["Black-eyed peas", "Pepper", "Onions", "Oil"], emoji: "🫘" },
  { name: "Akara Fritters", localName: "Akara", calories: 250, protein_g: 12, carbs_g: 24, fat_g: 12, region: "All regions", ingredients: ["Black-eyed peas", "Onions", "Oil"], emoji: "🧆" },
  { name: "Cornchaff", localName: "Cornchaff", calories: 410, protein_g: 18, carbs_g: 62, fat_g: 10, region: "Nord-Ouest", ingredients: ["Corn", "Beans", "Palm oil"], emoji: "🌽" },
  { name: "Garri Soakings", localName: "Garri", calories: 340, protein_g: 2, carbs_g: 78, fat_g: 1, region: "All regions", ingredients: ["Cassava flakes", "Sugar", "Water"], emoji: "🥣" },
  { name: "Egusi Pudding", localName: "Egusi Pudding", calories: 420, protein_g: 18, carbs_g: 14, fat_g: 32, region: "Sud-Ouest", ingredients: ["Melon seeds", "Spinach", "Palm oil"], emoji: "🍮" },
  { name: "Banga Soup", localName: "Banga", calories: 540, protein_g: 22, carbs_g: 16, fat_g: 44, region: "Sud-Ouest", ingredients: ["Palm fruit", "Fish", "Beef", "Spices"], emoji: "🌴" },
  { name: "Kati Kati Chicken", localName: "Kati Kati", calories: 460, protein_g: 38, carbs_g: 12, fat_g: 28, region: "Nord-Ouest", ingredients: ["Chicken", "Palm oil", "Njangsa spices"], emoji: "🍗" },
];
