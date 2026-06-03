import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ONESIGNAL_APP_ID = Deno.env.get("ONESIGNAL_APP_ID");
const ONESIGNAL_REST_API_KEY = Deno.env.get("ONESIGNAL_REST_API_KEY");

type Kind = "monday" | "sunday" | "feature" | "auto";

const PRESETS: Record<Exclude<Kind, "auto">, { type: string; title: string; message: string }> = {
  monday: {
    type: "challenge",
    title: "Défi de la semaine",
    message: "🏆 Le défi de la semaine est lancé ! Prêt à relever le challenge ?",
  },
  sunday: {
    type: "announcement",
    title: "Bilan hebdomadaire",
    message: "📊 Ton bilan de la semaine est prêt !",
  },
  feature: {
    type: "celebration",
    title: "Nouvelle fonctionnalité",
    message: "✨ Nouvelle fonctionnalité disponible sur DaveSnap !",
  },
};

const EMOJI: Record<string, string> = {
  announcement: "📢",
  challenge: "🔥",
  celebration: "🎉",
  important: "⚠️",
};

async function sendBroadcast(preset: { type: string; title: string; message: string }) {
  const emoji = EMOJI[preset.type] ?? "📢";
  const heading = `${emoji} ${preset.title}`;

  const osRes = await fetch("https://onesignal.com/api/v1/notifications", {
    method: "POST",
    headers: {
      Authorization: `Basic ${ONESIGNAL_REST_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      app_id: ONESIGNAL_APP_ID,
      included_segments: ["All"],
      headings: { en: heading, fr: heading },
      contents: { en: preset.message, fr: preset.message },
      url: "https://douvanesnap.lovable.app",
    }),
  });

  const osJson = await osRes.json().catch(() => ({}));
  if (!osRes.ok) throw new Error(osJson?.errors?.[0] ?? "OneSignal failed");

  const totalRecipients = Number(osJson.recipients ?? 0);
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
  await admin.from("broadcast_notifications").insert({
    title: preset.title,
    message: preset.message,
    type: preset.type,
    total_recipients: totalRecipients,
  });
  return totalRecipients;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    if (!ONESIGNAL_APP_ID || !ONESIGNAL_REST_API_KEY) {
      return new Response(JSON.stringify({ error: "OneSignal not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({}));
    let kind: Kind = ["monday", "sunday", "feature", "auto"].includes(body.kind) ? body.kind : "auto";

    // "auto" picks the message based on the current day (UTC)
    if (kind === "auto") {
      const day = new Date().getUTCDay(); // 0 = Sunday, 1 = Monday
      if (day === 1) kind = "monday";
      else if (day === 0) kind = "sunday";
      else {
        return new Response(JSON.stringify({ skipped: true, reason: "No scheduled message today" }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    const preset = PRESETS[kind as Exclude<Kind, "auto">];
    const recipients = await sendBroadcast(preset);

    return new Response(JSON.stringify({ success: true, kind, recipients }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("scheduled-broadcast error", e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
