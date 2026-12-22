import { supabase } from "@/integrations/supabase/client";

// Only public chat identity fields are returned by this authenticated function.
export async function searchProfileDirectory(options: {
  search?: string;
  ids?: string[];
  exclude?: string;
  limit?: number;
} = {}) {
  const { data, error } = await supabase.rpc("search_profile_directory", {
    search_text: options.search ?? null,
    profile_ids: options.ids ?? null,
    excluded_user_id: options.exclude ?? null,
    result_limit: options.limit ?? 50,
  });
  if (error) throw error;
  return data ?? [];
}