import { z } from "zod";
import { startCheckout } from "@/lib/payments/checkout";
import { readLimitedBody } from "@/lib/request-body";
import { logFailure } from "@/lib/safe-log";

// Plain form POST from the pay page, so it works without JavaScript.
export async function POST(request: Request) {
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  if (origin && origin !== url.origin)
    return new Response("Invalid request origin.", { status: 403 });
  let token: string | undefined;
  try {
    const form = new URLSearchParams(
      new TextDecoder().decode(await readLimitedBody(request, 2048))
    );
    token = z.uuid().parse(form.get("token"));
  } catch {
    return new Response("Invalid request.", { status: 400 });
  }
  const back = (message: string) =>
    Response.redirect(
      new URL(`/checkout/pay/${token}?message=${message}`, url),
      303
    );
  try {
    const result = await startCheckout(token);
    if (result.status === "redirect") return Response.redirect(result.url, 303);
    return back(result.status === "paid" ? "paid" : "unavailable");
  } catch {
    logFailure("checkout_start_failed");
    return back("failed");
  }
}
