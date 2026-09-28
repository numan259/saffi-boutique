export const fulfilmentStatuses = [
  "new",
  "in_production",
  "shipped",
  "cancelled",
] as const;
export const fulfilmentLabels: Record<string, string> = {
  new: "New",
  in_production: "In production",
  shipped: "Shipped",
  cancelled: "Cancelled",
};
export const paymentStatuses = [
  "awaiting_payment",
  "paid",
  "partially_refunded",
  "refunded",
  "disputed",
  "dispute_lost",
  "enquiry",
] as const;
export const paymentLabels: Record<string, string> = {
  enquiry: "Enquiry (no online payment)",
  awaiting_payment: "Not paid yet",
  paid: "Paid",
  partially_refunded: "Partly refunded",
  refunded: "Refunded",
  disputed: "Disputed — respond in Stripe",
  dispute_lost: "Dispute lost",
  pending: "Checkout open",
  failed: "Failed",
  expired: "Expired",
  duplicate: "Duplicate charge — refund in Stripe",
};
export const alertOutcomes = ["unmatched", "mismatch", "duplicate_payment"];
export const alertLabels: Record<string, string> = {
  unmatched: "Stripe reported a payment we could not match to an order",
  mismatch: "Stripe amount, currency or session did not match the order",
  duplicate_payment: "Customer was charged twice — refund the extra payment in Stripe",
};
