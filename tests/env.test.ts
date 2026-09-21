import { expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { isPublishableKey } from "@/lib/env";
it("rejects both modern and legacy server credentials in public configuration", () => {
  const legacy = (role: string) =>
    `header.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.signature`;
  expect(isPublishableKey("sb_secret_do-not-expose")).toBe(false);
  expect(isPublishableKey(legacy("service_role"))).toBe(false);
  expect(isPublishableKey(legacy("anon"))).toBe(true);
  expect(isPublishableKey("sb_publishable_example")).toBe(true);
  expect(isPublishableKey("invalid")).toBe(false);
});
