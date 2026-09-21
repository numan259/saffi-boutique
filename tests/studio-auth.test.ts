import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getUser: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: mocks.getUser } }),
}));
vi.mock("@/lib/env", () => ({ studioAdminId: () => "assigned-admin" }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));
import { requireStudioAdmin } from "@/lib/studio/auth";

beforeEach(() => vi.clearAllMocks());
it("redirects unauthenticated and rejected sessions", async () => {
  mocks.getUser.mockResolvedValue({
    data: { user: null },
    error: new Error("expired"),
  });
  await expect(requireStudioAdmin()).rejects.toThrow("redirect:/studio/login");
});
it("rejects another account even if its editable metadata claims admin access", async () => {
  mocks.getUser.mockResolvedValue({
    data: {
      user: {
        id: "someone-else",
        email_confirmed_at: "today",
        user_metadata: { role: "admin" },
      },
    },
    error: null,
  });
  await expect(requireStudioAdmin()).rejects.toThrow("message=denied");
});
it("rejects an unverified assigned account", async () => {
  mocks.getUser.mockResolvedValue({
    data: { user: { id: "assigned-admin", email_confirmed_at: null } },
    error: null,
  });
  await expect(requireStudioAdmin()).rejects.toThrow("message=denied");
});
it("permits the verified assigned account", async () => {
  mocks.getUser.mockResolvedValue({
    data: { user: { id: "assigned-admin", email_confirmed_at: "today" } },
    error: null,
  });
  expect((await requireStudioAdmin()).user.id).toBe("assigned-admin");
});
