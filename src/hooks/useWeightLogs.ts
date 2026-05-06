import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export type WeightLog = {
  id: string;
  user_id: string;
  weight_kg: number;
  logged_date: string;
  note: string | null;
  created_at: string;
};

export const useWeightLogs = () => {
  const { user } = useAuth();
  const [logs, setLogs] = useState<WeightLog[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from("weight_logs")
      .select("*")
      .eq("user_id", user.id)
      .order("logged_date", { ascending: true });
    setLogs((data as WeightLog[]) ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addLog = async (weight_kg: number, logged_date: string, note?: string) => {
    if (!user) return;
    const { error } = await supabase.from("weight_logs").insert({
      user_id: user.id,
      weight_kg,
      logged_date,
      note: note ?? null,
    });
    if (!error) await refresh();
    return error;
  };

  const deleteLog = async (id: string) => {
    await supabase.from("weight_logs").delete().eq("id", id);
    await refresh();
  };

  return { logs, loading, addLog, deleteLog, refresh };
};
