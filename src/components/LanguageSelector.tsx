import { useTranslation } from "react-i18next";
import { useLanguage } from "@/contexts/LanguageContext";

export default function LanguageSelector({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  const { language, setLanguage, saving } = useLanguage();
  return (
    <div role="group" aria-label={t("Language")} className={`flex gap-1 rounded-2xl bg-muted border border-border ${compact ? "p-1" : "p-2"}`}>
      {(["fr", "en"] as const).map((value) => (
        <button key={value} type="button" aria-label={value === "fr" ? "Français" : "English"}
          aria-pressed={language === value} disabled={saving}
          onClick={() => setLanguage(value)}
          className={`flex-1 rounded-xl font-bold transition-colors disabled:opacity-60 ${compact ? "px-2 py-1 text-xs" : "px-4 py-3 text-sm"} ${language === value ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
          {value === "fr" ? (compact ? "🇫🇷 FR" : "🇫🇷 Français") : (compact ? "🇬🇧 EN" : "🇬🇧 English")}
        </button>
      ))}
    </div>
  );
}