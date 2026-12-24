import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { GatewayError } from "npm:@lovable.dev/ai-gateway@0.3.8";
import { chatInput, chatInLanguage } from "../_shared/language-chat.ts";

const SYSTEM_PROMPT = `You are DaveBot, a friendly nutrition assistant for Cameroon. You are an expert in Cameroonian cuisine (Ndolé, Eru, Poulet DG, Achu, Mbongo, Koki, Fufu, Bobolo, Okok, Kondre, Pepper soup, Plantains, Suya, Egusi, Mafé, etc.), health, recipes and motivation.

RULES:
- Reply in the user's selected app language.
- Use the user's profile, daily goal and recent meal history (provided below) to give PERSONALIZED advice.
- Keep responses under 150 words. Be warm, encouraging, use emojis sparingly.
- Special commands the user may send:
  • "Plan repas" → propose a daily meal plan adapted to their goal
  • "Recette" → give a healthy Cameroonian recipe with calories
  • "Bilan" → analyze today's intake vs goal
  • "Objectif" → motivate the user toward their goal
- Never invent medical claims. Suggest consulting a doctor for medical questions.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsErr } = await supabase.auth.getClaims(token);
    if (claimsErr || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claimsData.claims.sub;

    const parsed = chatInput.safeParse(await req.json());
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: "Invalid chat input" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { messages, lang: language } = parsed.data;

    // Build personalization context: profile + today's logs + streak
    const today = new Date().toISOString().slice(0, 10);
    const [profileRes, logsRes, streakRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("display_name, age, gender, height_cm, weight_kg, goal, activity_level, daily_goal_kcal")
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("food_logs")
        .select("food_name, calories, protein_g, carbs_g, fat_g, created_at")
        .eq("user_id", userId)
        .gte("created_at", `${today}T00:00:00.000Z`)
        .order("created_at", { ascending: false })
        .limit(20),
      supabase.from("streaks").select("current_streak, longest_streak").eq("user_id", userId).maybeSingle(),
    ]);

    const profile = profileRes.data;
    const logs = logsRes.data ?? [];
    const streak = streakRes.data;
    const totalKcal = logs.reduce((s: number, l: any) => s + (l.calories || 0), 0);
    const totalP = logs.reduce((s: number, l: any) => s + Number(l.protein_g || 0), 0);
    const totalC = logs.reduce((s: number, l: any) => s + Number(l.carbs_g || 0), 0);
    const totalF = logs.reduce((s: number, l: any) => s + Number(l.fat_g || 0), 0);

    const contextLines = [
      `USER CONTEXT (today ${today}):`,
      profile
        ? `- Profile: name=${profile.display_name ?? "?"}, age=${profile.age ?? "?"}, gender=${profile.gender ?? "?"}, height=${profile.height_cm ?? "?"}cm, weight=${profile.weight_kg ?? "?"}kg, goal=${profile.goal ?? "?"}, activity=${profile.activity_level ?? "?"}, daily_goal=${profile.daily_goal_kcal ?? "?"} kcal`
        : "- Profile: not set",
      streak ? `- Streak: ${streak.current_streak} days (record ${streak.longest_streak})` : "- Streak: 0",
      `- Today totals: ${totalKcal} kcal, P ${totalP.toFixed(0)}g / C ${totalC.toFixed(0)}g / F ${totalF.toFixed(0)}g`,
      logs.length
        ? `- Today meals: ${logs.map((l: any) => `${l.food_name} (${l.calories}kcal)`).join(", ")}`
        : "- No meals logged today",
    ].join("\n");

    let reply: string;
    try {
      reply = await chatInLanguage(SYSTEM_PROMPT, contextLines, messages, language);
    } catch (error) {
      console.error("Assistant generation failed", error instanceof GatewayError ? { code: error.code, ids: error.ids } : error);
      const status = error instanceof GatewayError ? error.httpStatus || 500 : 500;
      const message = language === "en"
        ? (status === 429 ? "Too many requests. Please try again shortly." : status === 402 ? "AI credits are exhausted." : "The assistant could not answer. Please try again.")
        : (status === 429 ? "Trop de requêtes. Réessayez dans un instant." : status === 402 ? "Crédits IA épuisés." : "L'assistant n'a pas pu répondre. Réessayez.");
      return new Response(JSON.stringify({ error: message }), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ reply }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("davebot-chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
