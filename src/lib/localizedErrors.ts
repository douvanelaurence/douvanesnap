import { FunctionsHttpError } from "@supabase/supabase-js";
import i18n from "@/lib/i18n";

export function localizedErrorText(message: string | undefined, fallback = "Something went wrong. Please try again.") {
  return message && i18n.exists(message) ? i18n.t(message) : i18n.t(fallback);
}

export async function functionErrorMessage(error: unknown, fallback: string) {
  if (error instanceof FunctionsHttpError) {
    try {
      const details = await error.context.text();
      const data = JSON.parse(details);
      // These chat handlers already return errors in the requested app language.
      if (typeof data.error === "string") return data.error;
    } catch { /* Use the localized fallback when there is no error body. */ }
  }
  return localizedErrorText(error instanceof Error ? error.message : undefined, fallback);
}