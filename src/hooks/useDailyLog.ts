import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface FoodLog {
  id: string;
  food_name: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  confidence: string;
  notes: string | null;
  image_url: string | null;
  input_method: string | null;
  ingredients: any;
  created_at: string;
}

function todayRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toISOString();
  return { start, end };
}

export function useDailyLog() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id;

  const query = useQuery({
    queryKey: ["daily-log", userId],
    queryFn: async () => {
      if (!userId) return [];
      const { start, end } = todayRange();
      const { data, error } = await supabase
        .from("food_logs")
        .select("*")
        .eq("user_id", userId)
        .gte("created_at", start)
        .lt("created_at", end)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as FoodLog[];
    },
    enabled: !!userId,
  });

  const addMeal = useMutation({
    mutationFn: async (meal: {
      food_name: string;
      calories: number;
      protein_g: number;
      carbs_g: number;
      fat_g: number;
      confidence: string;
      notes: string;
      image_url: string;
      input_method?: string;
      ingredients?: any;
    }) => {
      if (!userId) throw new Error("Not authenticated");
      const { error } = await supabase
        .from("food_logs")
        .insert({
          food_name: meal.food_name,
          calories: meal.calories,
          protein_g: meal.protein_g,
          carbs_g: meal.carbs_g,
          fat_g: meal.fat_g,
          confidence: meal.confidence,
          notes: meal.notes,
          image_url: meal.image_url,
          input_method: meal.input_method || "photo",
          ingredients: meal.ingredients || null,
          user_id: userId,
          session_id: userId,
        } as any);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["daily-log"] }),
  });

  const logs = query.data ?? [];
  const totals = logs.reduce(
    (acc, l) => ({
      calories: acc.calories + l.calories,
      protein: acc.protein + Number(l.protein_g),
      carbs: acc.carbs + Number(l.carbs_g),
      fat: acc.fat + Number(l.fat_g),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  return { logs, totals, addMeal, isLoading: query.isLoading };
}
