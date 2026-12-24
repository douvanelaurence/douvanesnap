import { t as tr } from "i18next";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/hooks/useTheme";

const presets = [
  { hex: "#0f1117", label: "Dark Navy", icon: "🌑" },
  { hex: "#000000", label: "Pure Black", icon: "⚫" },
  { hex: "#1a1a2e", label: "Soft Dark", icon: "🌫️" },
  { hex: "#0d0d1f", label: "Deep Purple", icon: "🟣" },
  { hex: "#0a1628", label: "Dark Green", icon: "🌲" },
  { hex: "#1a0f0a", label: "Dark Brown", icon: "🟤" },
  { hex: "#0a0f1e", label: "Midnight Blue", icon: "🔵" },
  { hex: "#f8fafc", label: "Light Mode", icon: "⚪" },
];

const ThemeCustomizer = () => {
  useTranslation();
  const { bgColor, setTheme } = useTheme();

  return (
    <div className="space-y-4">
      <h3 className="text-hud-text-dim text-xs font-label font-bold uppercase tracking-wider"> {tr("Choose your theme")} </h3>
      
      {/* Preset swatches */}
      <div className="flex flex-wrap gap-3">
        {presets.map((p) => (
          <button
            key={p.hex}
            onClick={() => setTheme(p.hex)}
            className={`w-10 h-10 rounded-full flex items-center justify-center text-sm transition-all ${
              bgColor === p.hex ? "ring-2 ring-hud-blue ring-offset-2 ring-offset-hud-surface scale-110" : "hover:scale-105"
            }`}
            style={{ backgroundColor: p.hex, border: p.hex === "#000000" ? "1px solid #333" : undefined }}
            title={tr(p.label)}
          >
            {bgColor === p.hex && "✓"}
          </button>
        ))}
      </div>

      {/* Custom color picker */}
      <div className="flex items-center gap-3">
        <label className="text-hud-text-dim text-xs font-label"> {tr("Custom color")} </label>
        <input
          type="color"
          value={bgColor}
          onChange={(e) => setTheme(e.target.value)}
          className="w-8 h-8 rounded-full border-none cursor-pointer bg-transparent"
        />
      </div>

      {/* Preview card */}
      <div className="p-4 rounded-2xl border border-hud-outline/20" style={{ backgroundColor: bgColor }}>
        <div className="p-3 rounded-xl" style={{ backgroundColor: bgColor === "#f8fafc" ? "#ffffff" : `${bgColor}22` }}>
          <p className="font-headline font-bold text-sm" style={{ color: bgColor === "#f8fafc" ? "#0f1117" : "#e2e2eb" }}>
             {tr("Sample Meal Card")} </p>
          <p className="text-xs mt-1" style={{ color: bgColor === "#f8fafc" ? "#64748b" : "#bec8d2" }}>
             {tr("480 kcal • 32g Protein")} </p>
        </div>
      </div>
    </div>
  );
};

export default ThemeCustomizer;
