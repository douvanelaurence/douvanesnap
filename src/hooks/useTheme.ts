import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const LS_KEY = "davesnap_theme_bg";
const DEFAULT_BG = "#0f1117";

function hexToHSL(hex: string): string {
  let r = parseInt(hex.slice(1, 3), 16) / 255;
  let g = parseInt(hex.slice(3, 5), 16) / 255;
  let b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

function lighten(hex: string, pct: number): string {
  let r = parseInt(hex.slice(1, 3), 16);
  let g = parseInt(hex.slice(3, 5), 16);
  let b = parseInt(hex.slice(5, 7), 16);
  r = Math.min(255, r + Math.round((255 - r) * pct));
  g = Math.min(255, g + Math.round((255 - g) * pct));
  b = Math.min(255, b + Math.round((255 - b) * pct));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

const isLight = (hex: string) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 128;
};

export function useTheme() {
  const { user } = useAuth();
  const [bgColor, setBgColor] = useState(() => localStorage.getItem(LS_KEY) || DEFAULT_BG);

  // Apply theme to CSS variables
  const applyTheme = useCallback((hex: string) => {
    const root = document.documentElement;
    const light = isLight(hex);
    
    root.style.setProperty("--background", hexToHSL(hex));
    root.style.setProperty("--card", hexToHSL(light ? "#ffffff" : lighten(hex, 0.08)));
    root.style.setProperty("--popover", hexToHSL(light ? "#ffffff" : lighten(hex, 0.08)));
    root.style.setProperty("--muted", hexToHSL(light ? "#f1f5f9" : lighten(hex, 0.06)));
    root.style.setProperty("--border", hexToHSL(light ? "#e2e8f0" : lighten(hex, 0.12)));
    root.style.setProperty("--input", hexToHSL(light ? "#e2e8f0" : lighten(hex, 0.1)));
    
    // Text colors
    if (light) {
      root.style.setProperty("--foreground", "220 15% 10%");
      root.style.setProperty("--card-foreground", "220 15% 10%");
      root.style.setProperty("--popover-foreground", "220 15% 10%");
      root.style.setProperty("--muted-foreground", "215 16% 47%");
    } else {
      root.style.setProperty("--foreground", "233 20% 90%");
      root.style.setProperty("--card-foreground", "233 20% 90%");
      root.style.setProperty("--popover-foreground", "233 20% 90%");
      root.style.setProperty("--muted-foreground", "213 18% 65%");
    }
    
    // HUD specific overrides
    const hudSurface = hex;
    const hudCard = light ? "#ffffff" : lighten(hex, 0.08);
    const hudCardHigh = light ? "#f1f5f9" : lighten(hex, 0.12);
    const hudCardLow = light ? "#f8fafc" : lighten(hex, 0.04);
    const hudText = light ? "#0f1117" : "#e2e2eb";
    const hudTextDim = light ? "#64748b" : "#bec8d2";
    
    root.style.setProperty("--hud-surface", hudSurface);
    root.style.setProperty("--hud-card", hudCard);
    root.style.setProperty("--hud-card-high", hudCardHigh);
    root.style.setProperty("--hud-card-low", hudCardLow);
    root.style.setProperty("--hud-text", hudText);
    root.style.setProperty("--hud-text-dim", hudTextDim);

    // Set data attribute for light mode
    root.setAttribute("data-theme-light", light ? "true" : "false");
  }, []);

  useEffect(() => {
    applyTheme(bgColor);
  }, [bgColor, applyTheme]);

  // Load from Supabase on mount
  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("theme_bg_color")
      .eq("user_id", user.id)
      .single()
      .then(({ data }) => {
        if (data?.theme_bg_color) {
          setBgColor(data.theme_bg_color);
          localStorage.setItem(LS_KEY, data.theme_bg_color);
        }
      });
  }, [user]);

  const setTheme = useCallback(async (hex: string) => {
    setBgColor(hex);
    localStorage.setItem(LS_KEY, hex);
    applyTheme(hex);
    if (user) {
      await supabase.from("profiles").update({ theme_bg_color: hex }).eq("user_id", user.id);
    }
  }, [user, applyTheme]);

  return { bgColor, setTheme, isLightMode: isLight(bgColor) };
}
