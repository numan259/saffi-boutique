import type { Metadata } from "next";
import { PolicyPage } from "@/components/policy/policy-page";
import { business } from "@/lib/business";
import { countryOptions, dutiesNote } from "@/lib/commerce";
import { site, whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "Shipping, cancellations & refunds",
};

export default function ShippingReturns() {
  const whatsapp = whatsappLink();
  return (
    <PolicyPage
      eyebrow="Before you order"
      title="Shipping, cancellations & refunds"
    >
      <h2>Where we deliver</h2>
      <p>
        We deliver to {site.deliveryRegion}. At checkout you can only choose a
        delivery address in one of these countries:{" "}
        {countryOptions.map(country => country.name).join(", ")}.
      </p>
      <h2>Shipping cost and duties</h2>
      <p>Shipping is included in the price of every piece. {dutiesNote}</p>
      <h2>How long it takes</h2>
      <p>
        Each piece is made after you order it. Production takes{" "}
        {site.productionTime} from the day your payment is confirmed. Delivery
        time is on top of this and depends on your country. We send tracking
        details when your order ships.
      </p>
      <h2>Payment</h2>
      <p>
        You pay the full price when you order, through Stripe&rsquo;s secure
        checkout. We do not see or store your card details. Production only
        starts once your payment is confirmed.
      </p>
      <h2>Changing or cancelling an order</h2>
      <p>
        Because each piece is made for you, please message us as soon as
        possible if you need to change or cancel, quoting your order reference.
      </p>
      <ul>
        <li>
          <strong>Before your fabric is cut:</strong> we cancel and refund 100%
          of what you paid.
        </li>
        <li>
          <strong>After your fabric is cut:</strong> we refund{" "}
          {business.cutFabricRefundPercent}% of what you paid. The rest covers
          the fabric and work already done for you.
        </li>
        <li>
          <strong>After your order has shipped:</strong> it can no longer be
          cancelled, but the section below still applies if something is wrong.
        </li>
      </ul>
      <p>
        We tell you whether your fabric has been cut when you ask to cancel.
        Changes to size or measurements are usually only possible before cutting.
      </p>
      <h2>If something is wrong</h2>
      <p>
        Please check your piece when it arrives. If it is faulty, damaged, or
        not what you ordered (for example the wrong size or measurements),
        contact us within {business.reportProblemDays} days of delivery with
        your order reference and photos. We will offer an alteration, a remake
        or a refund. Your legal rights as a consumer are not affected.
      </p>
      <p>
        Made-to-measure pieces made correctly to the measurements you gave us
        cannot be returned simply because you changed your mind, unless the law
        in your country says otherwise.
      </p>
      <h2>Refunds</h2>
      <p>
        Refunds go back to the card or payment method you used, through Stripe.
        They usually appear within 5&ndash;10 working days, depending on your
        bank.
      </p>
      <h2>Contact</h2>
      <p>
        {whatsapp && <a href={whatsapp}>Message us on WhatsApp</a>}
        {whatsapp && business.supportEmail && " or email "}
        {business.supportEmail && (
          <a href={`mailto:${business.supportEmail}`}>{business.supportEmail}</a>
        )}
        .
      </p>
    </PolicyPage>
  );
}
