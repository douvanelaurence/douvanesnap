export interface Country {
  code: string; // ISO 3166-1 alpha-2
  name: string;
  dial: string; // calling code incl. +
  flag: string; // emoji
}

// African countries (and France) surfaced at the top, default Cameroon first.
export const PRIORITY_COUNTRIES: Country[] = [
  { code: "CM", name: "Cameroon", dial: "+237", flag: "🇨🇲" },
  { code: "NG", name: "Nigeria", dial: "+234", flag: "🇳🇬" },
  { code: "SN", name: "Senegal", dial: "+221", flag: "🇸🇳" },
  { code: "CI", name: "Côte d'Ivoire", dial: "+225", flag: "🇨🇮" },
  { code: "GH", name: "Ghana", dial: "+233", flag: "🇬🇭" },
  { code: "CG", name: "Congo", dial: "+242", flag: "🇨🇬" },
  { code: "FR", name: "France", dial: "+33", flag: "🇫🇷" },
];

export const OTHER_COUNTRIES: Country[] = [
  { code: "DZ", name: "Algeria", dial: "+213", flag: "🇩🇿" },
  { code: "AO", name: "Angola", dial: "+244", flag: "🇦🇴" },
  { code: "BJ", name: "Benin", dial: "+229", flag: "🇧🇯" },
  { code: "BF", name: "Burkina Faso", dial: "+226", flag: "🇧🇫" },
  { code: "BI", name: "Burundi", dial: "+257", flag: "🇧🇮" },
  { code: "CV", name: "Cape Verde", dial: "+238", flag: "🇨🇻" },
  { code: "CF", name: "Central African Rep.", dial: "+236", flag: "🇨🇫" },
  { code: "TD", name: "Chad", dial: "+235", flag: "🇹🇩" },
  { code: "KM", name: "Comoros", dial: "+269", flag: "🇰🇲" },
  { code: "CD", name: "DR Congo", dial: "+243", flag: "🇨🇩" },
  { code: "DJ", name: "Djibouti", dial: "+253", flag: "🇩🇯" },
  { code: "EG", name: "Egypt", dial: "+20", flag: "🇪🇬" },
  { code: "GQ", name: "Equatorial Guinea", dial: "+240", flag: "🇬🇶" },
  { code: "ER", name: "Eritrea", dial: "+291", flag: "🇪🇷" },
  { code: "ET", name: "Ethiopia", dial: "+251", flag: "🇪🇹" },
  { code: "GA", name: "Gabon", dial: "+241", flag: "🇬🇦" },
  { code: "GM", name: "Gambia", dial: "+220", flag: "🇬🇲" },
  { code: "GN", name: "Guinea", dial: "+224", flag: "🇬🇳" },
  { code: "GW", name: "Guinea-Bissau", dial: "+245", flag: "🇬🇼" },
  { code: "KE", name: "Kenya", dial: "+254", flag: "🇰🇪" },
  { code: "LS", name: "Lesotho", dial: "+266", flag: "🇱🇸" },
  { code: "LR", name: "Liberia", dial: "+231", flag: "🇱🇷" },
  { code: "LY", name: "Libya", dial: "+218", flag: "🇱🇾" },
  { code: "MG", name: "Madagascar", dial: "+261", flag: "🇲🇬" },
  { code: "MW", name: "Malawi", dial: "+265", flag: "🇲🇼" },
  { code: "ML", name: "Mali", dial: "+223", flag: "🇲🇱" },
  { code: "MR", name: "Mauritania", dial: "+222", flag: "🇲🇷" },
  { code: "MU", name: "Mauritius", dial: "+230", flag: "🇲🇺" },
  { code: "MA", name: "Morocco", dial: "+212", flag: "🇲🇦" },
  { code: "MZ", name: "Mozambique", dial: "+258", flag: "🇲🇿" },
  { code: "NA", name: "Namibia", dial: "+264", flag: "🇳🇦" },
  { code: "NE", name: "Niger", dial: "+227", flag: "🇳🇪" },
  { code: "RW", name: "Rwanda", dial: "+250", flag: "🇷🇼" },
  { code: "ST", name: "São Tomé & Príncipe", dial: "+239", flag: "🇸🇹" },
  { code: "SC", name: "Seychelles", dial: "+248", flag: "🇸🇨" },
  { code: "SL", name: "Sierra Leone", dial: "+232", flag: "🇸🇱" },
  { code: "SO", name: "Somalia", dial: "+252", flag: "🇸🇴" },
  { code: "ZA", name: "South Africa", dial: "+27", flag: "🇿🇦" },
  { code: "SS", name: "South Sudan", dial: "+211", flag: "🇸🇸" },
  { code: "SD", name: "Sudan", dial: "+249", flag: "🇸🇩" },
  { code: "SZ", name: "Eswatini", dial: "+268", flag: "🇸🇿" },
  { code: "TZ", name: "Tanzania", dial: "+255", flag: "🇹🇿" },
  { code: "TG", name: "Togo", dial: "+228", flag: "🇹🇬" },
  { code: "TN", name: "Tunisia", dial: "+216", flag: "🇹🇳" },
  { code: "UG", name: "Uganda", dial: "+256", flag: "🇺🇬" },
  { code: "ZM", name: "Zambia", dial: "+260", flag: "🇿🇲" },
  { code: "ZW", name: "Zimbabwe", dial: "+263", flag: "🇿🇼" },
  // Selected non-African for convenience
  { code: "BE", name: "Belgium", dial: "+32", flag: "🇧🇪" },
  { code: "CA", name: "Canada", dial: "+1", flag: "🇨🇦" },
  { code: "DE", name: "Germany", dial: "+49", flag: "🇩🇪" },
  { code: "IT", name: "Italy", dial: "+39", flag: "🇮🇹" },
  { code: "ES", name: "Spain", dial: "+34", flag: "🇪🇸" },
  { code: "GB", name: "United Kingdom", dial: "+44", flag: "🇬🇧" },
  { code: "US", name: "United States", dial: "+1", flag: "🇺🇸" },
];

export const ALL_COUNTRIES: Country[] = [...PRIORITY_COUNTRIES, ...OTHER_COUNTRIES];

export const DEFAULT_COUNTRY = PRIORITY_COUNTRIES[0]; // Cameroon

/** Auto-detect the user's country from the browser locale (e.g. "fr-CM" -> CM). */
export function detectCountry(): Country {
  try {
    const locales = [
      ...(navigator.languages ?? []),
      navigator.language,
    ].filter(Boolean) as string[];
    for (const loc of locales) {
      const region = loc.split("-")[1]?.toUpperCase();
      if (!region) continue;
      const match = ALL_COUNTRIES.find((c) => c.code === region);
      if (match) return match;
    }
    // Fallback: try timezone hint for a few African zones
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
    if (tz.includes("Douala")) return ALL_COUNTRIES.find((c) => c.code === "CM")!;
    if (tz.includes("Lagos")) return ALL_COUNTRIES.find((c) => c.code === "NG")!;
    if (tz.includes("Dakar")) return ALL_COUNTRIES.find((c) => c.code === "SN")!;
    if (tz.includes("Abidjan")) return ALL_COUNTRIES.find((c) => c.code === "CI")!;
    if (tz.includes("Accra")) return ALL_COUNTRIES.find((c) => c.code === "GH")!;
    if (tz.includes("Paris")) return ALL_COUNTRIES.find((c) => c.code === "FR")!;
  } catch {
    /* ignore */
  }
  return DEFAULT_COUNTRY;
}
