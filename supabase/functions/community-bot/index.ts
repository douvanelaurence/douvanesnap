// Community automation: weekly challenge (Mon), Sunday stats, milestone celebrations.
// Invoked via pg_cron with ?action=weekly | sunday | milestones
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.0";
import { corsHeaders } from "https://esm.sh/@supabase/supabase-js@2.95.0/cors";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const CHALLENGES = [
  "🏆 Défi de la semaine: Snap 5 repas Camerounais traditionnels !",
  "🥗 Défi: Mange 3 portions de légumes par jour pendant 7 jours !",
  "💧 Défi: Bois 8 verres d'eau chaque jour cette semaine !",
  "🚶 Défi: Snap ton petit-déj tous les jours pendant 7 jours !",
  "🌶️ Défi: Cuisine 1 plat sain Camerounais maison cette semaine !",
];

async function getCommunityId(sb: any): Promise<string | null> {
  const { data } = await sb.from("community_settings").select("conversation_id").eq("id", true).maybeSingle();
  return data?.conversation_id ?? null;
}

async function postAnnouncement(sb: any, convId: string, content: string) {
  // Use a service-role bot user — first admin, else first member
  const { data: admin } = await sb.from("user_roles").select("user_id").eq("role", "admin").limit(1).maybeSingle();
  const { data: anyMember } = await sb.from("conversation_members").select("user_id").eq("conversation_id", convId).limit(1).maybeSingle();
  const senderId = admin?.user_id ?? anyMember?.user_id;
  if (!senderId) return;
  await sb.from("messages").insert({
    conversation_id: convId,
    sender_id: senderId,
    type: "announcement",
    content,
  });
}

async function weekly(sb: any, convId: string) {
  const week = Math.floor(Date.now() / (7 * 86400000));
  const c = CHALLENGES[week % CHALLENGES.length];
  await postAnnouncement(sb, convId, c);
}

async function sundayStats(sb: any, convId: string) {
  const since = new Date(Date.now() - 7 * 86400000).toISOString();
  const { count: snaps } = await sb.from("food_logs").select("*", { count: "exact", head: true }).gte("created_at", since);
  const { count: members } = await sb.from("conversation_members").select("*", { count: "exact", head: true }).eq("conversation_id", convId);
  const msg = `📊 **Bilan de la semaine DaveSnap**\n\n🍽️ ${snaps ?? 0} repas snappés cette semaine\n👥 ${members ?? 0} membres dans la communauté\n\nBravo à toute la team ! 🇨🇲🔥`;
  await postAnnouncement(sb, convId, msg);
}

async function milestones(sb: any, convId: string) {
  // Celebrate any user whose streak hit a milestone today (7,14,30,60,100)
  const today = new Date().toISOString().slice(0, 10);
  const { data: streaks } = await sb.from("streaks").select("user_id,current_streak,last_logged_date").eq("last_logged_date", today);
  if (!streaks?.length) return;
  const milestones = [7, 14, 30, 60, 100, 200, 365];
  for (const s of streaks) {
    if (!milestones.includes(s.current_streak)) continue;
    const { data: profile } = await sb.from("profiles").select("display_name").eq("user_id", s.user_id).maybeSingle();
    const name = profile?.display_name || "Un membre";
    await postAnnouncement(sb, convId, `🔥 Bravo ${name} ! Streak de **${s.current_streak} jours** atteint ! 🎉`);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const url = new URL(req.url);
    const action = url.searchParams.get("action") ?? "weekly";
    const sb = createClient(SUPABASE_URL, SERVICE_ROLE);
    const convId = await getCommunityId(sb);
    if (!convId) return new Response(JSON.stringify({ error: "no community" }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    if (action === "weekly") await weekly(sb, convId);
    else if (action === "sunday") await sundayStats(sb, convId);
    else if (action === "milestones") await milestones(sb, convId);
    else return new Response(JSON.stringify({ error: "unknown action" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    return new Response(JSON.stringify({ ok: true, action }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
