import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage, Seller } from "@/components/policy/policy-page";
import { business } from "@/lib/business";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Terms of sale" };

export default function Terms() {
  return (
    <PolicyPage eyebrow="The small print" title="Terms of sale">
      <h2>Who you are buying from</h2>
      <p>
        Pieces on this website are sold by <Seller />.
        {business.supportEmail && (
          <>
            {" "}
            Contact:{" "}
            <a href={`mailto:${business.supportEmail}`}>
              {business.supportEmail}
            </a>
            .
          </>
        )}
      </p>
      <h2>Your order</h2>
      <p>
        When you pay at checkout you make an offer to buy the piece you
        selected, in the size or measurements you gave. Your order is accepted
        when your payment is confirmed and you receive an order reference.
        Photos show the design; handmade pieces vary slightly in colour and
        embroidery.
      </p>
      <h2>Price and payment</h2>
      <p>
        Prices are in US dollars and include shipping to the countries we
        deliver to. Payment is taken in full at checkout by Stripe. Import
        duties or local taxes in your country are not included.
      </p>
      <h2>Making and delivery</h2>
      <p>
        Production takes {site.productionTime} after payment, plus delivery
        time. If we expect a significant delay we will tell you, and you may
        cancel for a full refund.
      </p>
      <h2>Measurements</h2>
      <p>
        You are responsible for the size or measurements you give us. Please
        follow the measuring guidance on the order form and message us if you
        are unsure.
      </p>
      <h2>Cancellations, faults and refunds</h2>
      <p>
        You can cancel for a full refund before your fabric is cut, or for a{" "}
        {business.cutFabricRefundPercent}% refund after it is cut and before
        your order ships. Full details are in our{" "}
        <Link href="/shipping-returns">
          shipping, cancellation and refund policy
        </Link>
        .
      </p>
      <h2>Law</h2>
      <p>
        These terms are governed by the law of{" "}
        {business.governingLaw || "the country where the seller is based"}.
        Nothing in them limits your statutory rights as a consumer.
      </p>
    </PolicyPage>
  );
}
