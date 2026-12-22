import { beforeEach, describe, expect, it, vi } from "vitest";
import { searchProfileDirectory } from "@/lib/profileDirectory";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));

describe("private profile directory", () => {
  beforeEach(() => rpc.mockReset());

  it("uses the restricted directory for chat name search", async () => {
    const identity = { user_id: "chat-user", display_name: "Snapper", avatar_url: null };
    rpc.mockResolvedValue({ data: [identity], error: null });
    expect(await searchProfileDirectory({ search: "Snap", exclude: "self", limit: 15 })).toEqual([identity]);
    expect(rpc).toHaveBeenCalledWith("search_profile_directory", {
      search_text: "Snap", profile_ids: null, excluded_user_id: "self", result_limit: 15,
    });
  });

  it("looks up conversation identities without reading private profiles", async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    await searchProfileDirectory({ ids: ["sender"], limit: 1 });
    expect(rpc).toHaveBeenCalledWith("search_profile_directory", {
      search_text: null, profile_ids: ["sender"], excluded_user_id: null, result_limit: 1,
    });
  });

  it("propagates denied access rather than falling back to private profiles", async () => {
    const error = new Error("Authentication required");
    rpc.mockResolvedValue({ data: null, error });
    await expect(searchProfileDirectory()).rejects.toThrow("Authentication required");
    expect(rpc).toHaveBeenCalledTimes(1);
  });
});