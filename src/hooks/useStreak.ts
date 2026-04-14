import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export function useStreak() {
  const { user } = useAuth();

  const { data = { current: 0, longest: 0, weekDays: [] as boolean[] }, isLoading } = useQuery({
    queryKey: ["streak-v2", user?.id],
    queryFn: async () => {
      if (!user) return { current: 0, longest: 0, weekDays: Array(7).fill(false) };
      
      const { data: logs } = await supabase
        .from("food_logs")
        .select("created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(500);

      if (!logs || logs.length === 0) return { current: 0, longest: 0, weekDays: Array(7).fill(false) };

      const dates = new Set(logs.map(r => new Date(r.created_at).toISOString().slice(0, 10)));
      
      // Calculate streak
      let current = 0;
      const d = new Date();
      while (true) {
        const key = d.toISOString().slice(0, 10);
        if (dates.has(key)) {
          current++;
          d.setDate(d.getDate() - 1);
        } else break;
      }

      // Calculate this week (Mon-Sun)
      const today = new Date();
      const dayOfWeek = today.getDay(); // 0=Sun
      const monday = new Date(today);
      monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7));
      
      const weekDays: boolean[] = [];
      for (let i = 0; i < 7; i++) {
        const dd = new Date(monday);
        dd.setDate(monday.getDate() + i);
        weekDays.push(dates.has(dd.toISOString().slice(0, 10)));
      }

      return { current, longest: current, weekDays };
    },
    enabled: !!user,
  });

  return { currentStreak: data.current, longestStreak: data.longest, weekDays: data.weekDays, isLoading };
}
