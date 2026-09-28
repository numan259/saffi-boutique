import { describe, expect, it } from "vitest";
import previewProducts from "@/data/products.preview.json";
import {
  convertMeasurements,
  measurementFields,
} from "@/lib/orders/measurements";
import {
  emptyDraft,
  validateFit,
  validateOrder,
} from "@/lib/orders/validation";
import { orderSummary } from "@/lib/orders/summary";
import { whatsappLink } from "@/lib/site";
import { orderTotals, isShippingCountry } from "@/lib/commerce";
const product = previewProducts[0];
const valid = () => ({
  ...emptyDraft(product),
  size: "M",
  name: "Test Customer",
  email: "test@example.com",
  whatsapp: "+44 7700 900123",
  country: "GB",
  notes: "",
});

describe("measurement conversion", () => {
  it("converts entered measurements rather than reinterpreting the unit", () => {
    expect(
      convertMeasurements(
        { bust: "101.6", waist: "", hips: "invalid" },
        "cm",
        "in"
      )
    ).toEqual({ bust: "40", waist: "", hips: "invalid" });
    expect(convertMeasurements({ bust: "40" }, "in", "cm")).toEqual({
      bust: "101.6",
    });
  });
  it("keeps rounding error small after a round trip", () => {
    const result = convertMeasurements(
      convertMeasurements({ bust: "93" }, "cm", "in"),
      "in",
      "cm"
    );
    expect(Math.abs(Number(result.bust) - 93)).toBeLessThan(0.02);
  });
  it("does not invalidate a converted boundary measurement", () => {
    const draft = {
      ...valid(),
      fit: "custom" as const,
      unit: "in" as const,
      measurements: convertMeasurements(
        Object.fromEntries(
          measurementFields.map(field => [field.key, String(field.min)])
        ),
        "cm",
        "in"
      ),
    };
    expect(validateFit(draft, product)).toEqual({});
  });
});

describe("product-aware validation", () => {
  it("blocks advancing from fit without a size", () => {
    expect(validateFit(emptyDraft(product), product).size).toBeTruthy();
  });
  it("checks fit without requiring contact information prematurely", () => {
    expect(validateFit({ ...emptyDraft(product), size: "M" }, product)).toEqual(
      {}
    );
  });
  it("accepts a complete standard enquiry", () => {
    expect(validateOrder(valid(), product).draft).toBeDefined();
  });
  it("rejects unavailable sizes", () => {
    expect(
      validateOrder({ ...valid(), size: "XXL" }, product).errors.size
    ).toBeTruthy();
  });
  it("rejects unsupported custom sizing", () => {
    expect(
      validateFit(
        { ...valid(), fit: "custom" },
        { ...product, custom_available: false }
      ).fit
    ).toBeTruthy();
  });
  it("rejects forged customisations", () => {
    expect(
      validateOrder(
        { ...valid(), customisations: { unsupported: "yes" } },
        product
      ).errors.customisations
    ).toBeTruthy();
  });
  it("rejects malformed and oversized contact input", () => {
    expect(
      validateOrder(
        { ...valid(), whatsapp: "abcdefghi", notes: "x".repeat(2001) },
        product
      ).draft
    ).toBeUndefined();
  });
  it("accepts valid custom measurements and rejects non-finite measurements", () => {
    const measurements = Object.fromEntries(
      measurementFields.map(field => [
        field.key,
        String((field.min + field.max) / 2),
      ])
    );
    expect(
      validateOrder({ ...valid(), fit: "custom", measurements }, product).draft
    ).toBeDefined();
    expect(
      validateOrder(
        {
          ...valid(),
          fit: "custom",
          measurements: { ...measurements, bust: "Infinity" },
        },
        product
      ).errors.bust
    ).toBeTruthy();
  });
});

describe("summary and submission safety", () => {
  it("charges the full price in integer cents with shipping included", () => {
    expect(orderTotals(180)).toEqual({
      itemCents: 18000,
      shippingCents: 0,
      totalCents: 18000,
    });
    expect(orderTotals(179.99).totalCents).toBe(17999);
    expect(orderTotals(0.1 + 0.2).totalCents).toBe(30);
  });
  it("only accepts supported delivery countries", () => {
    expect(isShippingCountry("US")).toBe(true);
    expect(isShippingCountry("DE")).toBe(true);
    expect(isShippingCountry("PK")).toBe(false);
    expect(isShippingCountry("toString")).toBe(false);
    expect(
      validateOrder({ ...valid(), country: "PK" }, product).errors.country
    ).toBeTruthy();
    expect(
      validateOrder({ ...valid(), country: "United Kingdom" }, product).draft
    ).toBeUndefined();
  });
  it("describes full payment, production window and country", () => {
    const summary = orderSummary(product, valid(), undefined, true);
    expect(summary).toContain("shipping included");
    expect(summary).toContain("paid online");
    expect(summary).toContain("2–3 weeks");
    expect(summary).toContain("Delivery country: United Kingdom");
    expect(summary).not.toMatch(/deposit|balance|worldwide/i);
    expect(orderSummary(product, valid())).toContain("to be arranged");
    expect(whatsappLink("Hello & thanks")).toMatch(
      /^https:\/\/wa.me\/\d+\?text=Hello%20%26%20thanks$/
    );
  });
  it("includes contact and fit without inventing an order reference", () => {
    const summary = orderSummary(product, valid());
    expect(summary).toContain("Standard size: M");
    expect(summary).toContain("test@example.com");
    expect(summary).not.toContain("Reference:");
    expect(orderSummary(product, valid(), "AF-2609-0001")).toContain(
      "Reference: AF-2609-0001"
    );
  });
});
