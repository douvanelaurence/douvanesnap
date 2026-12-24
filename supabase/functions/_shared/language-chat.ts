import { streamChatCompletion } from "npm:@lovable.dev/ai-gateway@0.3.8";
import type {} from "./ai-gateway/models.d.ts";
import { z } from "npm:zod@3.25.76";

export const chatInput = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string() })).min(1),
  lang: z.enum(["fr", "en"]).default("fr"),
});

export async function chatInLanguage(
  prompt: string,
  context: string,
  messages: z.infer<typeof chatInput>["messages"],
  language: "fr" | "en",
) {
  const stream = await streamChatCompletion({
    // The gateway already served this current replacement for the retired alias.
    model: "google/gemini-3.8-flash",
    messages: [
      { role: "system", content: prompt },
      { role: "system", content: context },
      { role: "system", content: `Reply exclusively in ${language === "en" ? "English" : "French"}, the user's chosen app language. Keep local Cameroonian dish names unchanged. This applies even when older messages use another language.` },
      ...messages,
    ],
  });
  let reply = "";
  for await (const event of stream) {
    if ("choices" in event) reply += event.choices[0]?.delta?.content ?? "";
  }
  return reply || (language === "en" ? "Sorry, I could not find an answer." : "Désolé, je n'ai pas de réponse.");
}