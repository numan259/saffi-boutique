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
if (Number(process.versions.node.split(".")[0]) < 22)
  errors.push("Node.js 22 or later is required");
if (errors.length) {
  for (const error of errors) console.error(error);
  process.exitCode = 1;
} else
  console.log(
    "Environment shape checks passed. No secrets printed. This does not replace live database/browser checks."
  );
