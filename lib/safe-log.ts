import "server-only";
type Event =
  | "catalogue_read_failed"
  | "catalogue_image_failed"
  | "order_submit_failed"
  | "order_insert_failed";
export function logFailure(event: Event, code?: string) {
  // Do not accept error messages, request bodies, URLs, email addresses or tokens.
  console.error(
    JSON.stringify({
      event,
      code: code && /^[A-Z0-9_]{1,24}$/i.test(code) ? code : "unavailable",
    })
  );
}
