import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export function useWaterLog() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);

  const { data: glasses = 0, isLoading } = useQuery({
    queryKey: ["water-log", user?.id, today],
    queryFn: async () => {
      if (!user) return 0;
      const { data } = await supabase
        .from("water_logs")
        .select("glasses")
        .eq("user_id", user.id)
        .eq("logged_date", today)
        .maybeSingle();
      return data?.glasses ?? 0;
    },
    enabled: !!user,
  });

  const addGlass = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not authenticated");
      const { data: existing } = await supabase
        .from("water_logs")
        .select("id, glasses")
        .eq("user_id", user.id)
        .eq("logged_date", today)
        .maybeSingle();

      if (existing) {
        await supabase
          .from("water_logs")
          .update({ glasses: existing.glasses + 1 })
          .eq("id", existing.id);
      } else {
        await supabase
          .from("water_logs")
          .insert({ user_id: user.id, glasses: 1, logged_date: today });
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["water-log"] }),
  });

  return { glasses, addGlass, isLoading };
}
