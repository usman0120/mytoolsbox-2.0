import { ExternalLink, Mail } from "lucide-react";
import { PageShell, ToolHeader } from "@/components/common/workload-layouts";
import { CONTACT_URL, SITE_CONFIG } from "@/config/site";
import { UI_COPY } from "@/lib/ui-copy";

const FAQS = [
  {
    q: "Is it really free?",
    a: "Yes. There are no ads, plans or payments. AI features have a free daily allowance per device that resets at midnight UTC.",
  },
  {
    q: "Do I need an account?",
    a: "No. MyToolsBox has no accounts. Favorites, history and saved items stay in your browser; export a backup from Your stuff to move them.",
  },
  {
    q: "Are my files safe?",
    a: "File tools run in your browser and never upload your files. AI features send the text you submit to an AI provider to answer it. Each tool page says which applies.",
  },
  {
    q: "Can I request a tool or report a bug?",
    a: "Yes. Write to us with what you need or what went wrong, including the page address and your browser.",
  },
];

// No account and no backend form: messages go by email or to the external form in src/config/site.ts.
export function ContactPageClient() {
  const { t } = UI_COPY;
  return (
    <PageShell className="max-w-3xl">
      <ToolHeader title={t("contact_title")} description={t("contact_subtitle")} />

      <div className="grid gap-4 sm:grid-cols-2">
        <a
          href={`mailto:${SITE_CONFIG.email}`}
          className="flex items-start gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40"
        >
          <Mail className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
          <span>
            <span className="block text-sm font-semibold">Email</span>
            <span className="block text-sm text-muted-foreground">{SITE_CONFIG.email}</span>
          </span>
        </a>
        {CONTACT_URL ? (
          <a
            href={CONTACT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40"
          >
            <ExternalLink className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
            <span>
              <span className="block text-sm font-semibold">Contact form</span>
              <span className="block text-sm text-muted-foreground">Suggestions, questions and bug reports</span>
            </span>
          </a>
        ) : (
          <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
            A contact form is coming soon. Until then, email works best.
          </p>
        )}
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Quick answers</h2>
        <div className="mt-2">
          {FAQS.map((faq) => (
            <details key={faq.q} className="border-b border-border py-3">
              <summary className="cursor-pointer text-sm font-semibold">{faq.q}</summary>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
