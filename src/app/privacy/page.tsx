import { Metadata } from "next";
import { SITE_CONFIG } from "@/lib/constants";
import { PrivacyPageClient } from "./page-client";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `How ${SITE_CONFIG.name} handles data with no accounts: files are processed in your browser, your stuff stays on your device, and AI requests are rate-limited without identity.`,
};

export default function PrivacyPage() {
  return <PrivacyPageClient />;
}
