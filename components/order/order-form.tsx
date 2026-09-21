"use client";
import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import type { Product } from "@/lib/types";
import { ProductVisual } from "@/components/catalogue/product-card";
import { money, site, paymentSplit } from "@/lib/site";
import {
  convertMeasurements,
  measurementFields,
  sizeChart,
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

export function OrderForm({ product }: { product: Product }) {
  const [draft, setDraft] = useState(() => emptyDraft(product));
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<FormErrors>({});
  const [unitNotice, setUnitNotice] = useState("");
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);
  const submission = useRef<{ key: string; body: string } | null>(null);
  const [confirmation, setConfirmation] = useState<{
    reference: string;
    summary: string;
    whatsappUrl: string | null;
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
        }),
      });
      const payload = await response.json();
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
  if (confirmation)
    return (
      <section className="container py-16 space-y-5">
        <h1>Enquiry saved</h1>
        <p>
          Your reference: <strong>{confirmation.reference}</strong>
        </p>
        <p>
          This is an enquiry, not a paid or accepted order. We will confirm the
          details and deposit with you.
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
        <pre className="whitespace-pre-wrap border p-4">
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
          <p className="eyebrow">Order enquiry</p>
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
            <p>50% deposit: {money(paymentSplit(product.price_usd).deposit)}</p>
            <p>50% balance: {money(paymentSplit(product.price_usd).balance)}</p>
            <p>
              Delivery to {site.deliveryRegion}. Shipping costs confirmed on
              WhatsApp.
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
                      <caption>Preview size chart — {draft.unit}</caption>
                      <thead>
                        <tr>
                          <th scope="col">Size</th>
                          <th scope="col">Bust</th>
                          <th scope="col">Waist</th>
                          <th scope="col">Hips</th>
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
                              {[row.bust, row.waist, row.hips].map(
                                (value, index) => (
                                  <td key={index}>
                                    {Math.round(
                                      fromCm(value, draft.unit) * 10
                                    ) / 10}
                                  </td>
                                )
                              )}
                            </tr>
                          ))}
                      </tbody>
                    </table>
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
                    [
                      "country",
                      "Delivery country (Europe or USA)",
                      "text",
                      "country-name",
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
                  {orderSummary(product, draft)}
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
              <p className="form-note">
                This saves an enquiry. Your dress, final price and deposit will
                be confirmed with you. No payment is taken here.
              </p>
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
                {step === 1 ? "Continue to details" : "Review enquiry"}
              </button>
            ) : (
              <button
                type="submit"
                disabled={pending}
                className="button button--dark"
              >
                {pending ? "Saving…" : "Submit enquiry"}
              </button>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
