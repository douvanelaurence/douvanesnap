import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

// Tracks which user_ids are online via Supabase Presence on a global channel.
export function useOnlinePresence() {
  const { user } = useAuth();
  const [online, setOnline] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!user) return;
    const channel = supabase.channel("global-presence", { config: { presence: { key: user.id } } });

    channel.on("presence", { event: "sync" }, () => {
      const state = channel.presenceState();
      setOnline(new Set(Object.keys(state)));
    });

    channel.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await channel.track({ online_at: new Date().toISOString() });
      }
    });

    return () => { supabase.removeChannel(channel); };
  }, [user?.id]);

  return online;
}
