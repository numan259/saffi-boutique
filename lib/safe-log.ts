import "server-only";
type Event =
  | "catalogue_read_failed"
  | "catalogue_image_failed"
  | "order_submit_failed"
  | "order_insert_failed"
  | "checkout_start_failed"
  | "checkout_open_payment_failed"
  | "checkout_session_race"
  | "stripe_event_mode_mismatch"
  | "stripe_event_needs_review"
  | "stripe_event_failed"
  | "stripe_reconcile_failed";
export function logFailure(event: Event, code?: string) {
  // Do not accept error messages, request bodies, URLs, email addresses or tokens.
  // Codes are short identifiers such as a Postgres code or a Stripe event type.
  console.error(
    JSON.stringify({
      event,
      code: code && /^[A-Z0-9_.:-]{1,64}$/i.test(code) ? code : "unavailable",
    })
  );
}
