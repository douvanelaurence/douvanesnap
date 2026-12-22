import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DaveBotScreen from "@/pages/DaveBotScreen";

vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "test-user" } }) }));
vi.mock("@/components/TopBar", () => ({ default: () => <header>DaveSnap</header> }));
const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: () => ({ order: () => ({ limit: async () => ({ data: [] }) }) }) }),
      insert: async () => ({ error: null }),
    }),
    functions: { invoke },
  },
}));

describe("DaveBot language selection", () => {
  beforeEach(() => { localStorage.clear(); invoke.mockReset(); });
  afterEach(cleanup);

  it("switches to English and restores the selection on reopening", async () => {
    const view = render(<DaveBotScreen />);
    fireEvent.click(screen.getByRole("button", { name: "English", exact: true }));
    expect(screen.getByRole("button", { name: "English", exact: true })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByPlaceholderText("Ask DaveBot anything…")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Voice input", exact: true })).toBeInTheDocument();
    expect(localStorage.getItem("davebot_lang")).toBe("en");
    view.unmount();
    render(<DaveBotScreen />);
    expect(screen.getByRole("button", { name: "English", exact: true })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Français", exact: true }));
    expect(screen.getByPlaceholderText("Pose ta question à DaveBot…")).toBeInTheDocument();
  });

  it("sends the selected language with the next question", async () => {
    invoke.mockResolvedValue({ data: { reply: "Hello!" }, error: null });
    render(<DaveBotScreen />);
    fireEvent.click(screen.getByRole("button", { name: "English", exact: true }));
    fireEvent.change(screen.getByPlaceholderText("Ask DaveBot anything…"), { target: { value: "Hello" } });
    fireEvent.click(screen.getByRole("button", { name: "Send", exact: true }));
    await waitFor(() => expect(invoke).toHaveBeenCalledWith("davebot-chat", {
      body: { messages: [{ role: "user", content: "Hello" }], lang: "en" },
    }));
  });
});