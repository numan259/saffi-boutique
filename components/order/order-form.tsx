"use client";
import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import type { Product } from "@/lib/types";
import { ProductVisual } from "@/components/catalogue/product-card";
import { money, site } from "@/lib/site";
import { countryOptions, dutiesNote, priceNote } from "@/lib/commerce";
import { business } from "@/lib/business";

const { cutFabricRefundPercent } = business;
import {
  convertMeasurements,
  measurementFields,
  sizeChart,
  sizeChartColumns,
  fromCm,
  type Unit,
} from "@/lib/orders/measurements";
import {
  emptyDraft,
  validateFit,
  validateOrder,
  type FormErrors,
  type OrderDraft,
} from "@/lib/orders/validation";
import { orderSummary } from "@/lib/orders/summary";

export function OrderForm({
  product,
  paymentsLive,
}: {
  product: Product;
  paymentsLive: boolean;
}) {
  const [draft, setDraft] = useState(() => emptyDraft(product));
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<FormErrors>({});
  const [unitNotice, setUnitNotice] = useState("");
  const [pending, setPending] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const submitting = useRef(false);
  const submission = useRef<{ key: string; body: string } | null>(null);
  const [confirmation, setConfirmation] = useState<{
    reference: string;
    summary?: string;
    whatsappUrl?: string | null;
    payUrl?: string;
  } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const set = <K extends keyof OrderDraft>(key: K, value: OrderDraft[K]) => {
    setDraft(current => ({ ...current, [key]: value }));
    setErrors(current => ({ ...current, [key]: "", form: "" }));
  };
  const changeStep = (next: number) => {
    setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  };
  const changeUnit = (unit: Unit) => {
    if (unit === draft.unit) return;
    setDraft(current => ({
      ...current,
      unit,
      measurements: convertMeasurements(
        current.measurements,
        current.unit,
        unit
      ),
    }));
    setErrors({});
    setUnitNotice(
      `Existing measurements converted to ${unit === "cm" ? "centimetres" : "inches"}. Please check the values.`
    );
  };
  const continueStep = () => {
    const nextErrors =
      step === 1
        ? validateFit(draft, product)
        : validateOrder(draft, product).errors;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      requestAnimationFrame(() =>
        document.getElementById("form-errors")?.focus()
      );
      return;
    }
    changeStep(step + 1);
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (step !== 3) {
      continueStep();
      return;
    }
    if (submitting.current) return;
    const result = validateOrder(draft, product);
    if (!result.draft) {
      setErrors(result.errors);
      changeStep(Object.keys(validateFit(draft, product)).length ? 1 : 2);
      return;
    }
    if (paymentsLive && !acceptedTerms) {
      setErrors({ terms: "Please accept the terms and refund policy." });
      requestAnimationFrame(() =>
        document.getElementById("form-errors")?.focus()
      );
      return;
    }
    submitting.current = true;
    setPending(true);
    const requestBody = JSON.stringify({
      productSlug: product.slug,
      quotedPrice: product.price_usd,
      draft: result.draft,
    });
    if (!submission.current || submission.current.body !== requestBody)
      submission.current = { key: crypto.randomUUID(), body: requestBody };
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productSlug: product.slug,
          quotedPrice: product.price_usd,
          idempotencyKey: submission.current.key,
          draft: result.draft,
          ...(paymentsLive ? { acceptedTerms } : {}),
        }),
      });
      const payload = await response.json();
      if (response.ok && payload.checkoutUrl) {
        // Keep the button disabled while the browser leaves for Stripe.
        window.location.assign(payload.checkoutUrl);
        await new Promise(() => undefined);
      }
      if (response.ok && payload.reference) {
        setConfirmation(payload);
        return;
      }
      setErrors({
        form:
          payload.error ||
          "Your enquiry could not be saved. Please try again later.",
      });
    } catch {
      setErrors({
        form: "We could not connect. Your details are still here; please try again.",
      });
    } finally {
      submitting.current = false;
      setPending(false);
      requestAnimationFrame(() =>
        document.getElementById("form-errors")?.focus()
      );
    }
  };
  const fieldError = (key: string) =>
    errors[key] ? (
      <p id={`${key}-error`} className="field-error">
        {errors[key]}
      </p>
    ) : null;
  if (confirmation?.payUrl)
    return (
      <section className="container py-16 space-y-5">
        <h1>Order saved</h1>
        <p>
          Your reference: <strong>{confirmation.reference}</strong>
        </p>
        <p>
          Your order is saved, but secure payment could not be opened just now.
          Nothing has been charged.
        </p>
        <a className="button button--dark" href={confirmation.payUrl}>
          Continue to payment
        </a>
      </section>
    );
  if (confirmation)
    return (
      <section className="container py-16 space-y-5">
        <h1>Enquiry saved</h1>
        <p>
          Your reference: <strong>{confirmation.reference}</strong>
        </p>
        <p>
          This is an enquiry, not a paid or accepted order. We will confirm the
          details and payment with you.
        </p>
        {confirmation.whatsappUrl && (
          <a
            className="button"
            href={confirmation.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Continue on WhatsApp
          </a>
        )}
        <p>
          Your enquiry is saved even if WhatsApp does not open. Keep your
          reference.
        </p>
        <pre className="order-review border">
          {confirmation.summary}
        </pre>
      </section>
    );
  return (
    <section className="order-page container">
      <Link className="back-link" href={`/product/${product.slug}`}>
        Back to {product.name}
      </Link>
      <div className="order-heading">
        <div>
          <p className="eyebrow">
            {paymentsLive ? "Your order" : "Order enquiry"}
          </p>
          <h1>
            Let’s make it <em>yours.</em>
          </h1>
        </div>
        <p className="order-progress" aria-live="polite">
          Step {step} of 3
        </p>
      </div>
      <div className="order-layout">
        <aside className="order-summary">
          <ProductVisual product={product} />
          <div className="order-summary-copy">
            <span>Selected piece</span>
            <h2>{product.name}</h2>
            <strong>{money(product.price_usd)}</strong>
            <p>
              {priceNote} to {site.deliveryRegion}.
            </p>
            <p>
              {paymentsLive
                ? "Paid in full at secure checkout."
                : "Payment arranged with us after you send the enquiry."}
            </p>
            <p>Production: {site.productionTime}, plus delivery.</p>
          </div>
        </aside>
        <form className="order-form" onSubmit={submit} noValidate>
          <h2 ref={heading} tabIndex={-1}>
            {step === 1
              ? "Choose your fit"
              : step === 2
                ? "Customisation & contact"
                : paymentsLive
                  ? "Review your order"
                  : "Review your enquiry"}
          </h2>
          {Object.values(errors).some(Boolean) && (
            <div
              id="form-errors"
              className="error-summary"
              role="alert"
              tabIndex={-1}
            >
              <p>Please check the following:</p>
              <ul>
                {Object.entries(errors)
                  .filter(([, message]) => message)
                  .map(([key, message]) => (
                    <li key={key}>{message}</li>
                  ))}
              </ul>
            </div>
          )}
          {step === 1 && (
            <>
              <fieldset>
                <legend>Fit</legend>
                <div className="fit-choice-grid">
                  {product.available_sizes.length > 0 && (
                    <label className="fit-choice">
                      <input
                        type="radio"
                        name="fit"
                        checked={draft.fit === "standard"}
                        onChange={() => set("fit", "standard")}
                      />{" "}
                      Standard size
                    </label>
                  )}
                  {product.custom_available && (
                    <label className="fit-choice">
                      <input
                        type="radio"
                        name="fit"
                        checked={draft.fit === "custom"}
                        onChange={() => set("fit", "custom")}
                      />{" "}
                      Custom measurements
                    </label>
                  )}
                </div>
              </fieldset>
              <fieldset className="unit-row">
                <legend>Measurement unit</legend>
                <div className="unit-toggle">
                  {(["cm", "in"] as const).map(unit => (
                    <button
                      key={unit}
                      type="button"
                      className={draft.unit === unit ? "unit-active" : ""}
                      aria-pressed={draft.unit === unit}
                      onClick={() => changeUnit(unit)}
                    >
                      {unit === "cm" ? "cm" : "inches"}
                    </button>
                  ))}
                </div>
              </fieldset>
              <p role="status" className="form-note">
                {unitNotice}
              </p>
              {draft.fit === "standard" ? (
                <>
                  <fieldset>
                    <legend>Available sizes</legend>
                    <div className="size-options">
                      {product.available_sizes.map(size => (
                        <label
                          className={`size-option ${draft.size === size ? "size-option--active" : ""}`}
                          key={size}
                        >
                          <input
                            type="radio"
                            name="size"
                            value={size}
                            checked={draft.size === size}
                            onChange={() => set("size", size)}
                          />
                          {size}
                        </label>
                      ))}
                    </div>
                    {fieldError("size")}
                  </fieldset>
                  <div className="size-chart">
                    <table>
                      <caption>Size guide — your body measurements in {draft.unit}</caption>
                      <thead>
                        <tr>
                          <th scope="col">Size</th>
                          {sizeChartColumns.map(([key, label]) => (
                            <th scope="col" key={key}>
                              {label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {sizeChart
                          .filter(row =>
                            product.available_sizes.includes(row.size)
                          )
                          .map(row => (
                            <tr key={row.size}>
                              <th scope="row">{row.size}</th>
                              {sizeChartColumns.map(([key]) => (
                                <td key={key}>
                                  {Math.round(fromCm(row[key], draft.unit) * 10) /
                                    10}
                                </td>
                              ))}
                            </tr>
                          ))}
                      </tbody>
                    </table>
                    <p className="measurement-help">
                      Between sizes, choose the larger one or send custom
                      measurements. Hem length can be adjusted; add your height
                      in the notes.
                    </p>
                  </div>
                </>
              ) : (
                <div className="measurement-grid">
                  {measurementFields.map(field => (
                    <div className="field-group" key={field.key}>
                      <label htmlFor={field.key}>
                        {field.label} ({draft.unit})
                      </label>
                      <input
                        id={field.key}
                        inputMode="decimal"
                        value={draft.measurements[field.key] || ""}
                        aria-invalid={!!errors[field.key]}
                        aria-describedby={`${field.key}-hint${errors[field.key] ? ` ${field.key}-error` : ""}`}
                        onChange={event =>
                          set("measurements", {
                            ...draft.measurements,
                            [field.key]: event.target.value,
                          })
                        }
                      />
                      <p id={`${field.key}-hint`} className="measurement-help">
                        {field.hint}
                      </p>
                      {fieldError(field.key)}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
          {step === 2 && (
            <>
              {product.customisable.length > 0 && (
                <fieldset>
                  <legend>Customisation (optional)</legend>
                  <div className="field-grid">
                    {product.customisable.map(option => (
                      <div className="field-group" key={option}>
                        <label htmlFor={`option-${option}`}>{option}</label>
                        <input
                          id={`option-${option}`}
                          maxLength={200}
                          value={draft.customisations[option] || ""}
                          onChange={event =>
                            set("customisations", {
                              ...draft.customisations,
                              [option]: event.target.value,
                            })
                          }
                          placeholder="No preference"
                        />
                      </div>
                    ))}
                  </div>
                </fieldset>
              )}
              <div className="field-grid">
                {(
                  [
                    ["name", "Full name", "text", "name"],
                    ["email", "Email address", "email", "email"],
                    [
                      "whatsapp",
                      "WhatsApp number (with country code)",
                      "tel",
                      "tel",
                    ],
                  ] as const
                ).map(([key, label, type, autoComplete]) => (
                  <div className="field-group" key={key}>
                    <label htmlFor={key}>{label}</label>
                    <input
                      id={key}
                      type={type}
                      autoComplete={autoComplete}
                      required
                      maxLength={key === "email" ? 254 : 100}
                      value={draft[key]}
                      aria-invalid={!!errors[key]}
                      aria-describedby={
                        errors[key] ? `${key}-error` : undefined
                      }
                      onChange={event => set(key, event.target.value)}
                    />
                    {fieldError(key)}
                  </div>
                ))}
              </div>
              <div className="field-group">
                <label htmlFor="country">Delivery country</label>
                <select
                  id="country"
                  autoComplete="country"
                  required
                  value={draft.country}
                  aria-invalid={!!errors.country}
                  aria-describedby={
                    errors.country ? "country-error" : "country-hint"
                  }
                  onChange={event => set("country", event.target.value)}
                >
                  <option value="">Choose a country</option>
                  {countryOptions.map(option => (
                    <option key={option.code} value={option.code}>
                      {option.name}
                    </option>
                  ))}
                </select>
                <p id="country-hint" className="measurement-help">
                  We deliver to {site.deliveryRegion}. {dutiesNote}
                </p>
                {fieldError("country")}
              </div>
              <div className="field-group">
                <label htmlFor="notes">Notes for the maker (optional)</label>
                <textarea
                  id="notes"
                  rows={5}
                  maxLength={2000}
                  value={draft.notes}
                  onChange={event => set("notes", event.target.value)}
                />
                {fieldError("notes")}
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <div className="review-card">
                <pre className="order-review">
                  {orderSummary(product, draft, undefined, paymentsLive)}
                </pre>
              </div>
              <div className="review-edit">
                <button type="button" onClick={() => changeStep(1)}>
                  Edit fit
                </button>
                <button type="button" onClick={() => changeStep(2)}>
                  Edit contact & customisation
                </button>
              </div>
              {paymentsLive ? (
                <>
                  <p className="form-note">
                    Total to pay now:{" "}
                    <strong>{money(product.price_usd)}</strong> (
                    {priceNote.toLowerCase()}). {dutiesNote} Production takes{" "}
                    {site.productionTime} after payment, plus delivery.
                    Cancel before your fabric is cut for a full refund, or{" "}
                    {cutFabricRefundPercent}% after cutting.
                  </p>
                  <label className="terms-check">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      aria-invalid={!!errors.terms}
                      onChange={event => {
                        setAcceptedTerms(event.target.checked);
                        setErrors(current => ({ ...current, terms: "" }));
                      }}
                    />{" "}
                    I understand this dress is made to order and I accept the{" "}
                    <Link href="/terms" target="_blank">
                      terms
                    </Link>
                    ,{" "}
                    <Link href="/shipping-returns" target="_blank">
                      shipping &amp; refund policy
                    </Link>{" "}
                    and{" "}
                    <Link href="/privacy" target="_blank">
                      privacy notice
                    </Link>
                    .
                  </label>
                </>
              ) : (
                <p className="form-note">
                  This saves an enquiry. We will confirm your dress and payment
                  with you. No payment is taken here.
                </p>
              )}
            </>
          )}
          <div className="form-actions">
            {step > 1 ? (
              <button
                type="button"
                className="back-button"
                disabled={pending}
                onClick={() => changeStep(step - 1)}
              >
                Back
              </button>
            ) : (
              <span>Fit details</span>
            )}
            {step < 3 ? (
              <button
                type="button"
                className="button button--dark"
                onClick={continueStep}
              >
                {step === 1
                  ? "Continue to details"
                  : paymentsLive
                    ? "Review order"
                    : "Review enquiry"}
              </button>
            ) : (
              <button
                type="submit"
                disabled={pending}
                className="button button--dark"
              >
                {pending
                  ? paymentsLive
                    ? "Opening secure payment…"
                    : "Saving…"
                  : paymentsLive
                    ? `Pay ${money(product.price_usd)} securely`
                    : "Submit enquiry"}
              </button>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
