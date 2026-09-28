import type { Metadata } from "next";
import { PolicyPage, Seller } from "@/components/policy/policy-page";
import { business } from "@/lib/business";

export const metadata: Metadata = { title: "Privacy notice" };

export default function Privacy() {
  return (
    <PolicyPage eyebrow="Your information" title="Privacy notice">
      <h2>Who is responsible</h2>
      <p>
        <Seller /> is responsible for the personal information you give on this
        website.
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
      <h2>What we collect and why</h2>
      <ul>
        <li>
          Your name, email, WhatsApp number and delivery country and address,
          to make, deliver and discuss your order.
        </li>
        <li>Your size or body measurements and notes, to make your piece.</li>
        <li>
          Payment details are entered on Stripe&rsquo;s checkout and handled by
          Stripe. We receive confirmation of payment, not your card number.
        </li>
      </ul>
      <p>
        We use this information to carry out our contract with you and to meet
        legal and accounting duties. We do not sell it or use it for
        advertising.
      </p>
      <h2>Who we share it with</h2>
      <p>
        Stripe (payments), Supabase (secure order database), our hosting
        provider, WhatsApp (if you message us) and the courier who delivers
        your order. Some of these providers process data outside your country
        under their own safeguards.
      </p>
      <h2>How long we keep it</h2>
      <p>
        We keep order details for {business.retentionMonths} months after
        delivery, or longer where accounting law requires, then delete or
        anonymise them.
      </p>
      <h2>Your rights</h2>
      <p>
        You can ask to see, correct or delete your information, or object to
        how we use it, by contacting us. You can also complain to your local
        data protection authority.
      </p>
      <h2>Cookies</h2>
      <p>
        This shop does not use advertising or analytics cookies. Stripe sets its
        own cookies on its checkout page to prevent fraud.
      </p>
    </PolicyPage>
  );
}
