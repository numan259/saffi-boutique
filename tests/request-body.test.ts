import { expect, it } from "vitest";
import { readLimitedBody } from "@/lib/request-body";
it("bounds bodies even without a content-length header", async () => {
  const request = new Request("https://example.test", {
    method: "POST",
    body: "123456",
  });
  await expect(readLimitedBody(request, 5)).rejects.toThrow("Body too large");
  const valid = new Request("https://example.test", {
    method: "POST",
    body: "12345",
  });
  expect(new TextDecoder().decode(await readLimitedBody(valid, 5))).toBe(
    "12345"
  );
});
