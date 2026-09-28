// Selling rules shared by the browser form and the server. The server is the
// authority: it recomputes every amount from the published product.

export const currency = "usd";
// Customers pay the full dress price at checkout. Shipping is included.
export const shippingCents = 0;

// Countries customers can order to. Confirm the exact list with the maker before
// launch (see docs/launch-todo.md); Stripe only accepts addresses in these countries.
export const shippingCountries = {
  US: "United States",
  GB: "United Kingdom",
  AT: "Austria",
  BE: "Belgium",
  BG: "Bulgaria",
  HR: "Croatia",
  CY: "Cyprus",
  CZ: "Czechia",
  DK: "Denmark",
  EE: "Estonia",
  FI: "Finland",
  FR: "France",
  DE: "Germany",
  GR: "Greece",
  HU: "Hungary",
  IS: "Iceland",
  IE: "Ireland",
  IT: "Italy",
  LV: "Latvia",
  LT: "Lithuania",
  LU: "Luxembourg",
  MT: "Malta",
  NL: "Netherlands",
  NO: "Norway",
  PL: "Poland",
  PT: "Portugal",
  RO: "Romania",
  SK: "Slovakia",
  SI: "Slovenia",
  ES: "Spain",
  SE: "Sweden",
  CH: "Switzerland",
} as const;
export type CountryCode = keyof typeof shippingCountries;
export const countryOptions = Object.entries(shippingCountries)
  .map(([code, name]) => ({ code: code as CountryCode, name }))
  .sort((a, b) =>
    a.code === "US" ? -1 : b.code === "US" ? 1 : a.name.localeCompare(b.name)
  );
export const isShippingCountry = (code: string): code is CountryCode =>
  Object.hasOwn(shippingCountries, code);

export const toCents = (price: number) => Math.round(price * 100);
export function orderTotals(price: number) {
  const itemCents = toCents(price);
  return {
    itemCents,
    shippingCents,
    totalCents: itemCents + shippingCents,
  };
}

// Wording shown beside prices. Keep it in step with the policy pages.
export const priceNote = "Shipping included";
export const dutiesNote =
  "Import duties or local taxes are not included and may be charged by your country on delivery.";
