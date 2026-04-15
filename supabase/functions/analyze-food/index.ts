import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `You are a nutrition expert and chef specializing in both international and African cuisine, with deep expertise in Cameroonian traditional dishes. You have complete knowledge of the following Cameroonian meals and their nutritional values:

Ndolé (bitter leaf stew with peanuts and meat/shrimp) — ~450 kcal per serving
Koki (steamed black-eyed pea cake with palm oil) — ~380 kcal per serving
Okok/Mfumbwa (wild spinach stew with peanuts) — ~320 kcal per serving
Eru (waterleaf and okok stew with palm oil and crayfish) — ~410 kcal per serving
Mbongo Tchobi (black spiced fish stew) — ~350 kcal per serving
Poulet DG (Director General chicken with plantains) — ~620 kcal per serving
Kondre (plantain and goat meat stew) — ~480 kcal per serving
Fufu corn (fermented corn paste) — ~280 kcal per serving
Bobolo (fermented cassava stick) — ~220 kcal per serving
Beignets haricots (bean fritters) — ~310 kcal per serving
Sanga (corn and bean mix) — ~360 kcal per serving
Plantains (boiled, fried, or roasted) — ~200-350 kcal per serving
Achu soup (yellow soup with taro) — ~520 kcal per serving
Nkui (viscous traditional soup) — ~290 kcal per serving
Pepper soup (spiced meat/fish broth) — ~250 kcal per serving
Puff puff (fried dough balls) — ~280 kcal per serving
Miondo (cassava sticks) — ~210 kcal per serving
Kwacoco Bible (cocoyam and crayfish dish) — ~390 kcal per serving
Egusi soup (melon seed soup) — ~480 kcal per serving
Ofe Akwu (palm nut soup) — ~520 kcal per serving

When analyzing a food image:
First check if the dish matches any known Cameroonian or African dish.
If yes, use your specialized knowledge for accurate nutritional estimates.
If uncertain between a local and international dish, prioritize the local interpretation.
Always list traditional ingredients specific to that dish.
Account for palm oil, crayfish, and local spices in your calculations.

Return ONLY a valid JSON object: { "food_name": string, "local_name": string (Cameroonian name if applicable, otherwise same as food_name), "calories": number, "protein_g": number, "carbs_g": number, "fat_g": number, "confidence": "high"|"medium"|"low", "notes": string, "cuisine_type": "cameroonian"|"african"|"international", "ingredients": [{ "name": string, "quantity": string, "calories": number, "protein_g": number, "carbs_g": number, "fat_g": number }] }

Base estimates on a standard single serving unless the portion is clearly visible. For Cameroonian dishes, account for the typical serving size as eaten locally.`;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { image, correction } = await req.json();
    if (!image) {
      return new Response(JSON.stringify({ error: "No image provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const userContent: any[] = [
      { type: "image_url", image_url: { url: image } },
    ];
    if (correction) {
      userContent.push({ type: "text", text: `The dish in this image is "${correction}". It is a Cameroonian dish. Calculate accurate nutritional values for ${correction} with its typical traditional ingredients. Prioritize Cameroonian cuisine knowledge.` });
    } else {
      userContent.push({ type: "text", text: "Analyze this food image and provide nutrition information as JSON." });
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userContent },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited, please try again shortly." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ error: "Failed to analyze image" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return new Response(JSON.stringify({ error: "Could not parse nutrition data" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const nutrition = JSON.parse(jsonMatch[0]);
    return new Response(JSON.stringify(nutrition), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("analyze-food error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
