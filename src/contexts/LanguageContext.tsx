import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import i18n, { type AppLanguage } from "@/lib/i18n";
import { toast } from "sonner";

const LanguageContext = createContext<{
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => void;
  saving: boolean;
}>({ language: "fr", setLanguage: () => {}, saving: false });

export const useLanguage = () => useContext(LanguageContext);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { i18n: current } = useTranslation();
  const qc = useQueryClient();
  const language: AppLanguage = current.language === "en" ? "en" : "fr";
  const key = ["app-language", user?.id];
  const latestUser = useRef(user?.id);
  latestUser.current = user?.id;

  const { data: saved } = useQuery({
    queryKey: key,
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("language").eq("user_id", user!.id).maybeSingle();
      if (error) throw error;
      return data?.language === "en" || data?.language === "fr" ? data.language : null;
    },
  });

  useEffect(() => {
    if (saved) void i18n.changeLanguage(saved);
  }, [saved, user?.id]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const change = useMutation({
    mutationFn: async (next: AppLanguage) => {
      if (!user) return;
      const { error } = await supabase.from("profiles").update({ language: next }).eq("user_id", user.id).select("language").single();
      if (error) throw error;
    },
    onMutate: async (next) => {
      await qc.cancelQueries({ queryKey: key });
      const previous = language;
      qc.setQueryData(key, next);
      await i18n.changeLanguage(next);
      return { previous, userId: user?.id };
    },
    onError: (_error, _next, context) => {
      if (context?.userId !== latestUser.current) return;
      qc.setQueryData(key, context?.previous ?? "fr");
      void i18n.changeLanguage(context?.previous ?? "fr");
      toast.error(i18n.t("Could not save language. Please try again."));
    },
  });

  const migratedUser = useRef<string>();
  useEffect(() => {
    if (!user || saved !== null || migratedUser.current === user.id) return;
    migratedUser.current = user.id;
    try {
      const legacy = localStorage.getItem("davebot_lang");
      if (legacy === "fr" || legacy === "en") change.mutate(legacy);
    } catch { /* Storage can be unavailable; profile saving still works. */ }
  }, [saved, user?.id]);

  return (
    <LanguageContext.Provider value={{ language, saving: change.isPending, setLanguage: (next) => {
      if (!change.isPending && next !== language) change.mutate(next);
    } }}>
      {children}
    </LanguageContext.Provider>
  );
}