// Confirms the live Supabase project has the payment upgrade applied.
// Usage: node --env-file=.env.local scripts/check-database.mjs
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("Supabase URL or secret key is missing.");
  process.exit(1);
}
const checks = [
  ["orders payment columns", "orders?select=payment_status,public_token,total_cents&limit=0"],
  ["order_payments table", "order_payments?select=id&limit=0"],
  ["payment_events table", "payment_events?select=stripe_event_id&limit=0"],
  ["order_status_history table", "order_status_history?select=id&limit=0"],
];
let failed = false;
for (const [label, path] of checks) {
  const response = await fetch(`${url}/rest/v1/${path}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  console.log(`${response.ok ? "ok  " : "MISSING"} ${label}`);
  if (!response.ok) failed = true;
}
if (failed) {
  console.error("\nApply supabase/payments-upgrade.sql in the Supabase SQL Editor, then rerun.");
  process.exit(1);
}
console.log("\nPayment database upgrade is applied.");
