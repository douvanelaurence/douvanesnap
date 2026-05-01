// Lightweight wrapper around Google Analytics gtag.js
// Safe to call before gtag.js loads — events queue into dataLayer.

type GtagEvent =
  | "snap_taken"
  | "meal_logged"
  | "premium_upgrade"
  | "barcode_scanned"
  | "voice_used"
  | "onboarding_complete"
  | "meal_shared";

declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
    dataLayer?: any[];
  }
}

export const trackEvent = (event: GtagEvent, params: Record<string, any> = {}) => {
  try {
    if (typeof window === "undefined") return;
    if (typeof window.gtag === "function") {
      window.gtag("event", event, params);
    } else {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event, ...params });
    }
  } catch {
    // never let analytics break the app
  }
};
