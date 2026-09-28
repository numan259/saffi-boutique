import fs from "node:fs";
const errors = [];
const required = [
  "NEXT_PUBLIC_SITE_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SECRET_KEY",
  "STUDIO_ADMIN_USER_ID",
];
for (const name of required)
  if (!process.env[name]) errors.push(`${name} is missing`);
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
if (publicKey.startsWith("sb_secret_"))
  errors.push("A secret key is configured in a browser-visible variable");
if (!/^\d{8,15}$/.test(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || ""))
  errors.push("WhatsApp number must contain 8-15 digits with country code");
if (
  !/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(
    process.env.STUDIO_ADMIN_USER_ID || ""
  )
)
  errors.push("Studio account UUID is invalid");
try {
  const url = new URL(process.env.NEXT_PUBLIC_SITE_URL);
  if (url.pathname !== "/" || url.search || url.hash)
    errors.push("Site URL must be an origin, without a path or query");
  if (
    process.argv.includes("--launch") &&
    (url.protocol !== "https:" || /localhost|127\.0\.0\.1/.test(url.hostname))
  )
    errors.push("Launch requires the real HTTPS domain");
} catch {
  errors.push("Site URL is invalid");
}
// Online payments (Stripe). Keys are checked for shape only and never printed.
const launch = process.argv.includes("--launch");
const payments = process.env.PAYMENTS_ENABLED === "true";
const stripeKey = process.env.STRIPE_SECRET_KEY || "";
if (payments) {
  if (!/^sk_(test|live)_/.test(stripeKey))
    errors.push("PAYMENTS_ENABLED is true but STRIPE_SECRET_KEY is missing or not a secret key");
  if (!(process.env.STRIPE_WEBHOOK_SECRET || "").startsWith("whsec_"))
    errors.push("PAYMENTS_ENABLED is true but STRIPE_WEBHOOK_SECRET is missing");
}
for (const [name, value] of Object.entries(process.env))
  if (name.startsWith("NEXT_PUBLIC_") && /^(sk|rk)_(test|live)_|^whsec_/.test(value || ""))
    errors.push(`${name} exposes a Stripe secret to browsers`);
if (launch) {
  if (!payments) errors.push("Launch requires PAYMENTS_ENABLED=true");
  if (!stripeKey.startsWith("sk_live_"))
    errors.push("Launch requires a live Stripe key (sk_live_...)");
  const business = fs.readFileSync("lib/business.ts", "utf8");
  for (const field of ["legalName", "address", "supportEmail", "governingLaw"])
    if (new RegExp(`${field}: ""`).test(business))
      errors.push(`lib/business.ts: ${field} is blank`);
  if (/policiesReviewed: false/.test(business))
    errors.push("lib/business.ts: policiesReviewed is false");
  if (process.env.INDEXING_ENABLED !== "true")
    errors.push("Launch requires INDEXING_ENABLED=true on the real domain");
}
if (Number(process.versions.node.split(".")[0]) < 22)
  errors.push("Node.js 22 or later is required");
if (errors.length) {
  for (const error of errors) console.error(error);
  process.exitCode = 1;
} else
  console.log(
    "Environment shape checks passed. No secrets printed. This does not replace live database/browser checks."
  );
