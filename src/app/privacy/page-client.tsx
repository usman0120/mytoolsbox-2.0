import Link from "next/link";
import { BarChart3, Database, GitBranch, ShieldCheck, Sparkles } from "lucide-react";
import { PageShell, ToolHeader } from "@/components/common/workload-layouts";

const H2 = "mb-3 flex items-center gap-2 text-lg font-semibold text-foreground";

export function PrivacyPageClient() {
  return (
    <PageShell className="max-w-3xl">
      <ToolHeader title="Privacy Policy" description="What stays on your device, and the few features that use online services." />
      <p className="mb-8 text-xs text-muted-foreground">Last updated: November 26, 2026</p>
      <div className="space-y-8 text-sm leading-7 text-muted-foreground">
        <section>
          <h2 className={H2}>
            <ShieldCheck className="size-5 text-primary" aria-hidden />
            Files stay on your device
          </h2>
          <p>
            File tools (PDF, image, video, audio and the rest) run in your browser using Web Workers and WebAssembly. Your files are
            never uploaded to our servers.
          </p>
        </section>
        <section>
          <h2 className={H2}>
            <Database className="size-5 text-primary" aria-hidden />
            No accounts
          </h2>
          <p>
            MyToolsBox has no sign-in and no user accounts. Favorites, history, preferences, saved items and saved Flows are kept in
            this browser (IndexedDB and local storage) on this device only. We can&apos;t see or restore them. Use{" "}
            <Link href="/me?tab=backup" className="text-primary underline">
              Your stuff → Backup
            </Link>{" "}
            to export a file you can restore on another device, or to clear everything.
          </p>
        </section>
        <section>
          <h2 className={H2}>
            <Sparkles className="size-5 text-primary" aria-hidden />
            AI features
          </h2>
          <p>
            AI tools send the text you submit to an AI provider to produce the answer. We don&apos;t store prompts or answers. To keep
            the free allowance fair, we count requests per device and per network address in a short-lived rate-limit store; the
            counters reset daily and are not linked to any identity. Don&apos;t submit confidential information.
          </p>
        </section>
        <section>
          <h2 className={H2}>
            <GitBranch className="size-5 text-primary" aria-hidden />
            Flows
          </h2>
          <p>
            Flow steps process files on your device and pass results directly between steps. Input files and results are not kept
            after you leave the page; Flow definitions are saved in this browser.
          </p>
        </section>
        <section>
          <h2 className={H2}>
            <BarChart3 className="size-5 text-primary" aria-hidden />
            Website analytics
          </h2>
          <p>
            We may use privacy-friendly analytics to count page views and tool usage. Events never include file contents or the text
            you type into tools.
          </p>
        </section>
        <section className="border-t pt-6">
          <h2 className="mb-3 text-lg font-semibold text-foreground">Questions</h2>
          <p>
            Reach us through the{" "}
            <Link href="/contact" className="text-primary underline">
              Contact
            </Link>{" "}
            page.
          </p>
        </section>
      </div>
    </PageShell>
  );
}
