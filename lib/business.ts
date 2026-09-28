// The legal seller shown on policy pages and required before live payments.
// Fill these in once the merchant (Stripe account holder) is confirmed.
// Live Stripe keys are refused while any required field is blank.
export const business = {
  // Provisional (2026-09-28): confirm the exact legal seller before live payments.
  legalName: "Shabbir Saffi, trading as Saffi Boutique",
  // Postal address customers and Stripe see for the business.
  address: "",
  supportEmail: "",
  // Country whose consumer law the terms are written for, e.g. "England and Wales".
  governingLaw: "",
  // Set to true after the terms, privacy and refund pages have been reviewed.
  policiesReviewed: false,
  // Cancellation refunds: in full before the fabric is cut, this percentage after.
  cutFabricRefundPercent: 75,
  // Days after delivery a customer has to report a fault or wrong item.
  reportProblemDays: 14,
  // How long order and measurement details are kept after delivery.
  retentionMonths: 24,
  lastUpdated: "2026-09-28",
};

export function missingBusinessDetails() {
  const missing: string[] = [];
  if (!business.legalName.trim()) missing.push("legal name");
  if (!business.address.trim()) missing.push("business address");
  if (!/^\S+@\S+\.\S+$/.test(business.supportEmail))
    missing.push("support email");
  if (!business.governingLaw.trim()) missing.push("governing law");
  if (!business.policiesReviewed) missing.push("policy review");
  return missing;
}
