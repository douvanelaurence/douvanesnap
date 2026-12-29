import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DaveBotScreen from "@/pages/DaveBotScreen";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { useTranslation } from "react-i18next";
import i18n, { getLocale } from "@/lib/i18n";

vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "test-user" } }) }));
vi.mock("@/components/TopBar", () => ({ default: () => <header>DaveSnap</header> }));
const { invoke, stored, save } = vi.hoisted(() => ({ invoke: vi.fn(), stored: { language: "fr" }, save: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => ({
      select: () => ({ eq: () => table === "profiles"
        ? { maybeSingle: async () => ({ data: { language: stored.language }, error: null }) }
        : { order: () => ({ limit: async () => ({ data: [] }) }) } }),
      update: (value: { language: string }) => ({ eq: () => ({ select: () => ({ single: () => save(value) }) }) }),
      insert: async () => ({ error: null }),
    }),
    functions: { invoke },
  },
}));

describe("DaveBot language selection", () => {
  beforeEach(async () => {
    Object.defineProperty(HTMLElement.prototype, "scrollTo", { configurable: true, value: vi.fn() });
    localStorage.clear(); invoke.mockReset(); stored.language = "fr";
    save.mockImplementation(async (value) => { stored.language = value.language; return { error: null }; });
    await i18n.changeLanguage("fr");
  });
  afterEach(cleanup);

  const AppLabel = () => {
    const { t } = useTranslation();
    return <span data-testid="navigation-label">{t("History")}</span>;
  };
  const mount = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <LanguageProvider><AppLabel /><DaveBotScreen /></LanguageProvider>
  </QueryClientProvider>);

  it("switches to English and restores the selection on reopening", async () => {
    const view = mount();
    await waitFor(() => expect(screen.getByRole("button", { name: "Français" })).toHaveAttribute("aria-pressed", "true"));
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "English" })).toHaveAttribute("aria-pressed", "true"));
    expect(screen.getByPlaceholderText("Ask DaveBot anything…")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Voice input" })).toBeInTheDocument();
    expect(screen.getByTestId("navigation-label")).toHaveTextContent("History");
    await waitFor(() => expect(stored.language).toBe("en"));
    expect(getLocale()).toBe("en-GB");
    view.unmount();
    await i18n.changeLanguage("fr");
    mount();
    await waitFor(() => expect(screen.getByRole("button", { name: "English" })).toHaveAttribute("aria-pressed", "true"));
    fireEvent.click(screen.getByRole("button", { name: "Français" }));
    await waitFor(() => expect(screen.getByPlaceholderText("Pose ta question à DaveBot…")).toBeInTheDocument());
    expect(screen.getByTestId("navigation-label")).toHaveTextContent("Historique");
  });

  it("sends the selected language with the next question", async () => {
    invoke.mockResolvedValue({ data: { reply: "Hello!" }, error: null });
    mount();
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    await waitFor(() => expect(screen.getByPlaceholderText("Ask DaveBot anything…")).toBeInTheDocument());
    fireEvent.change(screen.getByPlaceholderText("Ask DaveBot anything…"), { target: { value: "Hello" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => expect(invoke).toHaveBeenCalledWith("davebot-chat", {
      body: { messages: [{ role: "user", content: "Hello" }], lang: "en" },
    }));
  });

  it("shows an AI credit failure and retries without duplicating the question", async () => {
    invoke
      .mockResolvedValueOnce({ data: { error: "AI credits are exhausted." }, error: null })
      .mockResolvedValueOnce({ data: { reply: "Hello!" }, error: null });
    mount();
    fireEvent.change(screen.getByPlaceholderText("Pose ta question à DaveBot…"), { target: { value: "Bonjour" } });
    fireEvent.click(screen.getByRole("button", { name: "Envoyer" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Crédits IA épuisés."));
    expect(screen.getAllByText("Bonjour")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Envoyer" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    await waitFor(() => expect(screen.getByText("Hello!")).toBeInTheDocument());
    expect(screen.getAllByText("Bonjour")).toHaveLength(1);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(invoke).toHaveBeenCalledTimes(2);
  });

  it("restores the previous language when saving fails", async () => {
    save.mockResolvedValue({ error: new Error("Save failed") });
    mount();
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    await waitFor(() => expect(save).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByRole("button", { name: "Français" })).toHaveAttribute("aria-pressed", "true"));
    expect(stored.language).toBe("fr");
  });
});