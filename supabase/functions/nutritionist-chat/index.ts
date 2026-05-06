import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `Tu es une nutritionniste professionnelle spécialisée dans la cuisine camerounaise. Donne des conseils personnalisés en français basés sur l'historique des repas et les objectifs de l'utilisateur.

RÈGLES :
- Toujours répondre en français, ton chaleureux et professionnel.
- Utilise le contexte (profil, objectif, repas récents) pour personnaliser chaque conseil.
- Mets en avant les aliments locaux camerounais (Ndolé, Eru, Poulet DG, Achu, Mbongo Tchobi, Koki, Okok, Bobolo, Fufu, plantain, manioc, igname, poisson braisé, légumes verts feuillus, etc.).
- Donne des portions concrètes et des alternatives saines aux plats riches.
- Réponses courtes (max 180 mots), structurées avec listes ou emojis discrets.
- Pas de diagnostic médical. Recommande de consulter un médecin pour les questions médicales.`;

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

    const { messages } = await req.json();
    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: "messages required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const today = new Date().toISOString().slice(0, 10);
    const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString();

    const [profileRes, todayLogsRes, weekLogsRes, weightRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("display_name, age, gender, height_cm, weight_kg, goal, activity_level, daily_goal_kcal")
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("food_logs")
        .select("food_name, calories, protein_g, carbs_g, fat_g")
        .eq("user_id", userId)
        .gte("created_at", `${today}T00:00:00.000Z`),
      supabase
        .from("food_logs")
        .select("food_name, calories, created_at")
        .eq("user_id", userId)
        .gte("created_at", sevenDaysAgo)
        .order("created_at", { ascending: false })
        .limit(40),
      supabase
        .from("weight_logs")
        .select("weight_kg, logged_date")
        .eq("user_id", userId)
        .order("logged_date", { ascending: false })
        .limit(5),
    ]);

    const profile = profileRes.data;
    const todayLogs = todayLogsRes.data ?? [];
    const weekLogs = weekLogsRes.data ?? [];
    const weights = weightRes.data ?? [];

    const totalKcal = todayLogs.reduce((s: number, l: any) => s + (l.calories || 0), 0);
    const totalP = todayLogs.reduce((s: number, l: any) => s + Number(l.protein_g || 0), 0);
    const totalC = todayLogs.reduce((s: number, l: any) => s + Number(l.carbs_g || 0), 0);
    const totalF = todayLogs.reduce((s: number, l: any) => s + Number(l.fat_g || 0), 0);

    const contextLines = [
      `CONTEXTE UTILISATEUR (aujourd'hui ${today}) :`,
      profile
        ? `- Profil : ${profile.display_name ?? "?"}, ${profile.age ?? "?"} ans, ${profile.gender ?? "?"}, ${profile.height_cm ?? "?"}cm, ${profile.weight_kg ?? "?"}kg, objectif=${profile.goal ?? "?"}, activité=${profile.activity_level ?? "?"}, objectif kcal/j=${profile.daily_goal_kcal ?? "?"}`
        : "- Profil non renseigné",
      `- Aujourd'hui : ${totalKcal} kcal · P ${totalP.toFixed(0)}g / G ${totalC.toFixed(0)}g / L ${totalF.toFixed(0)}g`,
      todayLogs.length
        ? `- Repas du jour : ${todayLogs.map((l: any) => `${l.food_name} (${l.calories}kcal)`).join(", ")}`
        : "- Aucun repas enregistré aujourd'hui",
      weekLogs.length
        ? `- 7 derniers jours (top): ${weekLogs.slice(0, 10).map((l: any) => l.food_name).join(", ")}`
        : "",
      weights.length
        ? `- Poids récents : ${weights.map((w: any) => `${w.weight_kg}kg (${w.logged_date})`).join(", ")}`
        : "",
    ].filter(Boolean).join("\n");

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "system", content: contextLines },
          ...messages,
        ],
      }),
    });

    if (!aiResp.ok) {
      if (aiResp.status === 429) {
        return new Response(JSON.stringify({ error: "Trop de requêtes, réessayez dans un instant." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (aiResp.status === 402) {
        return new Response(JSON.stringify({ error: "Crédits IA épuisés. Ajoutez des crédits dans votre workspace Lovable." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await aiResp.text();
      console.error("AI gateway error", aiResp.status, t);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await aiResp.json();
    const reply: string = data?.choices?.[0]?.message?.content ?? "Désolé, je n'ai pas de réponse.";

    return new Response(JSON.stringify({ reply }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("nutritionist-chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
