import type { Metadata } from "next";
export const metadata: Metadata = { title: "How it works" };
// Wording depends on whether online payment is switched on at runtime.
export const dynamic = "force-dynamic";
export { HowItWorksContent as default } from "@/components/public-content";
