import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import translations from "@/data/translations.json";

export type AppLanguage = "fr" | "en";
export const getLocale = () => i18n.language === "en" ? "en-GB" : "fr-FR";

void i18n.use(initReactI18next).init({
  resources: { en: { translation: translations.en }, fr: { translation: translations.fr } },
  lng: "fr",
  fallbackLng: "en",
  keySeparator: false,
  nsSeparator: false,
  interpolation: { escapeValue: false },
  initImmediate: false,
});

export default i18n;