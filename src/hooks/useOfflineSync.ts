import { t as tr } from "i18next";
import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const QUEUE_KEY = "davesnap_offline_queue";

interface PendingMeal {
  food_name: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  confidence: string;
  notes: string;
  image_url: string;
  input_method: string;
  ingredients?: any;
  timestamp: number;
}

function getQueue(): PendingMeal[] {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]");
  } catch {
    return [];
  }
}

function setQueue(q: PendingMeal[]) {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
}

export function useOfflineSync() {
  const { user } = useAuth();
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pendingCount, setPendingCount] = useState(getQueue().length);

  const syncQueue = useCallback(async () => {
    if (!user || !navigator.onLine) return;
    const queue = getQueue();
    if (queue.length === 0) return;

    const remaining: PendingMeal[] = [];
    for (const meal of queue) {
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
          input_method: meal.input_method,
          ingredients: meal.ingredients,
          user_id: user.id,
          session_id: user.id,
        });
      if (error) {
        remaining.push(meal);
      }
    }
    setQueue(remaining);
    setPendingCount(remaining.length);
    if (remaining.length < queue.length) {
      toast.success(tr("Synced {{count}} offline meals", { count: queue.length - remaining.length }));
    }
  }, [user]);

  const addToQueue = useCallback((meal: Omit<PendingMeal, "timestamp">) => {
    const queue = getQueue();
    queue.push({ ...meal, timestamp: Date.now() });
    setQueue(queue);
    setPendingCount(queue.length);
  }, []);

  useEffect(() => {
    const onOnline = () => { setIsOnline(true); syncQueue(); };
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [syncQueue]);

  // Try syncing on mount
  useEffect(() => { syncQueue(); }, [syncQueue]);

  return { isOnline, pendingCount, addToQueue, syncQueue };
}
