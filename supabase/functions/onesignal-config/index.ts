import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const ONESIGNAL_APP_ID = Deno.env.get("ONESIGNAL_APP_ID") ?? "";

// Returns the PUBLIC OneSignal app id so the web SDK can initialize.
// The app id is a publishable identifier (safe to expose); the REST API key is never returned.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  return new Response(JSON.stringify({ appId: ONESIGNAL_APP_ID }), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
