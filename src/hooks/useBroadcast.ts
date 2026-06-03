import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type BroadcastType = "announcement" | "challenge" | "celebration" | "important";

export interface BroadcastRecord {
  id: string;
  title: string;
  message: string;
  type: string;
  total_recipients: number;
  sent_at: string;
}

export const useBroadcastHistory = (enabled: boolean) =>
  useQuery({
    queryKey: ["broadcast-history"],
    enabled,
    queryFn: async (): Promise<BroadcastRecord[]> => {
      const { data, error } = await supabase
        .from("broadcast_notifications")
        .select("id, title, message, type, total_recipients, sent_at")
        .order("sent_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data as BroadcastRecord[]) || [];
    },
  });

export const useSendBroadcast = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { title: string; message: string; type: BroadcastType }) => {
      const { data, error } = await supabase.functions.invoke("send-broadcast", {
        body: payload,
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      return data as { success: boolean; recipients: number };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["broadcast-history"] }),
  });
};

// Estimated audience = number of profiles (registered users)
export const useUserCount = (enabled: boolean) =>
  useQuery({
    queryKey: ["broadcast-user-count"],
    enabled,
    queryFn: async (): Promise<number> => {
      const { count, error } = await supabase
        .from("profiles")
        .select("id", { count: "exact", head: true });
      if (error) throw error;
      return count ?? 0;
    },
  });
