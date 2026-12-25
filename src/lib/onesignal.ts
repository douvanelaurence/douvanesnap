// OneSignal Web Push integration for DaveSnap.
import { t as tr } from "i18next";
// The public OneSignal App ID is fetched from the `onesignal-config` edge function,
// so no build-time env var is required. The REST API key stays server-side only.

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

declare global {
  interface Window {
    OneSignalDeferred?: Array<(os: any) => void>;
  }
}

let started = false;

const isPreviewOrIframe = (): boolean => {
  try {
    if (window.self !== window.top) return true;
  } catch {
    return true;
  }
  const host = window.location.hostname;
  return host.includes("id-preview--") || host.includes("lovableproject.com") || host === "localhost";
};

const loadSdk = () =>
  new Promise<void>((resolve, reject) => {
    if (document.getElementById("onesignal-sdk")) return resolve();
    const s = document.createElement("script");
    s.id = "onesignal-sdk";
    s.src = "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js";
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Failed to load OneSignal SDK"));
    document.head.appendChild(s);
  });

export const initOneSignal = async () => {
  if (started) return;
  started = true;

  // Web push needs a real (non-iframe) https origin to work correctly.
  if (isPreviewOrIframe()) return;

  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/onesignal-config`, {
      headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` },
    });
    const { appId } = await res.json();
    if (!appId) return;

    await loadSdk();
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async (OneSignal: any) => {
      await OneSignal.init({
        appId,
        allowLocalhostAsSecureOrigin: true,
        promptOptions: {
          slidedown: {
            prompts: [
              {
                type: "push",
                autoPrompt: true,
                text: {
                  actionMessage: tr("DaveSnap veut vous envoyer des notifications 🔔"),
                  acceptButton: tr("Autoriser"),
                  cancelButton: tr("Plus tard"),
                },
              },
            ],
          },
        },
      });
      // Auto-subscribe: show the permission prompt on launch.
      try {
        await OneSignal.Slidedown.promptPush();
      } catch {
        // ignore if already prompted/subscribed
      }
    });
  } catch (e) {
    console.warn("OneSignal init skipped:", e);
  }
};
