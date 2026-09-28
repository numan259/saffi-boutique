import type { ReactNode } from "react";
import { business, missingBusinessDetails } from "@/lib/business";

export function PolicyPage({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  const draft = missingBusinessDetails().length > 0;
  return (
    <>
      <section className="page-intro page-intro--short container">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p>Last updated {business.lastUpdated}.</p>
      </section>
      <section className="policy container">
        {draft && (
          <p className="policy-draft" role="note">
            This policy is being finalised. If you have a question before
            ordering, please message us.
          </p>
        )}
        {children}
      </section>
    </>
  );
}

export function Seller() {
  if (!business.legalName) return <>Saffi Boutique</>;
  return (
    <>
      {business.legalName}
      {business.address ? `, ${business.address}` : ""}
    </>
  );
}
