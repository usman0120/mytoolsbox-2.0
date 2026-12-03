import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Link2, ShieldCheck, Sparkles } from "lucide-react";
import { SPACES } from "@/spaces";
import { SITE_CONFIG } from "@/config/site";
import { WORKFLOW_PRESETS } from "@/flows/presets";
import { OPERATIONS } from "@/flows/model";
import { getManifestById, manifestsInSpace, TOOL_MANIFESTS, toolUrl } from "@/tools/registry";
import { SpaceChip, SpaceGlyph } from "@/components/shell/space-glyph";
import { ManifestCard } from "@/components/tools/manifest-card";
import { DropPanel } from "@/components/home/drop-panel";
import { compactCatalog } from "@/tools/catalog";
import { HomeAsk } from "@/components/home/home-ask";
import { JumpBackIn } from "@/components/home/jump-back-in";
import { jsonLd, pageMetadata } from "@/lib/seo/manifest";

export const metadata: Metadata = {
  ...pageMetadata({
    title: `${SITE_CONFIG.name} – Get Small Jobs Done. Free & Private`,
    description: "Free tools for PDFs, images, video, code, calculators, study and AI. Files are processed on your device. No sign-up, no ads, no watermarks.",
    path: "",
  }),
  title: { absolute: `${SITE_CONFIG.name} – Get Small Jobs Done. Free, Private, No Sign-up` },
};

const POPULAR = [
  "media.compress-image", "docs.merge-pdf", "docs.compress-pdf", "media.resize-image", "ai.math-solver", "dev.json-formatter",
  "docs.pdf-to-jpg", "calc.loan-calculator", "create.qr-code-generator", "media.video-to-gif", "work.word-counter", "docs.jpg-to-pdf",
];
const QUICK = [
  "docs.compress-pdf", "docs.merge-pdf", "media.compress-image", "media.remove-background",
  "docs.pdf-to-word", "create.qr-code-generator", "dev.json-formatter", "calc.loan-calculator",
];
const FEATURED_FLOWS = ["pdf-images-200kb", "image-email-pack", "photos-letter-pdf", "text-analysis"];

const WHY = [
  { icon: ShieldCheck, title: "Private by design", body: "Files are processed in your browser. Nothing is uploaded, so nothing can leak, and most tools work offline." },
  { icon: Link2, title: "Connected", body: "Every result waits in your Tray. Send it to the next tool, or chain steps into a Flow, without uploading twice." },
  { icon: Sparkles, title: "Free, really", body: "No ads, no paywalls and no watermarks. AI help is free within a generous daily allowance." },
];

export default function Home() {
  const popular = POPULAR.map(getManifestById).filter((m) => m !== undefined);
  const quick = QUICK.map(getManifestById).filter((m) => m !== undefined);
  const flows = FEATURED_FLOWS.map((id) => WORKFLOW_PRESETS.find((f) => f.id === id)).filter((f) => f !== undefined);
  const jumpIndex = TOOL_MANIFESTS.map((m) => ({ id: m.id, name: m.name, url: toolUrl(m), space: m.space, color: SPACES.find((s) => s.id === m.space)!.color }));
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_CONFIG.name,
      url: SITE_CONFIG.url,
      potentialAction: { "@type": "SearchAction", target: `${SITE_CONFIG.url}/search?q={search_term_string}`, "query-input": "required name=search_term_string" },
    },
    { "@context": "https://schema.org", "@type": "Organization", name: SITE_CONFIG.name, url: SITE_CONFIG.url, logo: `${SITE_CONFIG.url}/brand/icon-512.png` },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />

      <section aria-label="Start here" className="container-content grid items-center gap-8 pt-10 pb-8 lg:grid-cols-12 lg:gap-12 lg:pt-16 lg:pb-10">
        <div className="lg:col-span-7">
          <h1 className="text-[40px] leading-[1.05] font-bold lg:text-[56px] lg:leading-[60px]">Get small jobs done.</h1>
          <p className="mt-4 max-w-xl text-lg text-muted-foreground">
            Free tools for PDFs, images, video, code, math and more. Files never leave your device.
          </p>
          <HomeAsk />
          <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-4 text-success" /> Files stay on your device
            </span>
            <span>No sign-up</span>
            <span>No ads</span>
          </p>
          <ul aria-label="Quick actions" className="mt-6 flex flex-wrap gap-2">
            {quick.map((m) => (
              <li key={m.id}>
                <Link href={toolUrl(m)} className="inline-flex h-9 items-center gap-2 rounded-full border bg-card px-3 text-sm hover:border-foreground/30">
                  <span style={{ color: SPACES.find((sp) => sp.id === m.space)!.color }}>
                    <SpaceGlyph space={m.space} className="size-4" />
                  </span>
                  {m.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-5">
          <DropPanel catalog={compactCatalog()} />
        </div>
      </section>

      <JumpBackIn tools={jumpIndex} />

      <section aria-labelledby="popular" className="container-content pb-12">
        <div className="mb-5 flex items-baseline justify-between gap-4">
          <h2 id="popular" className="text-2xl font-semibold md:text-[32px]">
            Popular right now
          </h2>
          <Link href="/tools" className="text-sm text-muted-foreground hover:text-foreground">
            All tools A–Z
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4">
          {popular.map((m) => (
            <ManifestCard key={m.id} tool={m} />
          ))}
        </div>
      </section>

      <section aria-labelledby="spaces" className="container-content pb-12">
        <h2 id="spaces" className="mb-5 text-2xl font-semibold md:text-[32px]">
          Pick a Space
        </h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {SPACES.map((s) => {
            const all = manifestsInSpace(s.id);
            const top = s.featured.map((slug) => all.find((m) => m.slug === slug)).filter((m) => m !== undefined).slice(0, 3);
            return (
              <div key={s.id} className="relative flex flex-col rounded-xl border bg-card p-3 transition-colors hover:border-foreground/20 sm:p-4">
                <Link href={`/${s.slug}`} className="flex items-center gap-3 after:absolute after:inset-0">
                  <SpaceChip space={s.id} color={s.color} />
                  <span>
                    <span className="block font-heading text-base font-semibold">{s.name}</span>
                    <span className="hidden text-xs text-muted-foreground sm:block">{all.length} tools</span>
                  </span>
                </Link>
                <div className="relative z-10 mt-3 hidden flex-wrap gap-1.5 sm:flex">
                  {top.map((m) => (
                    <Link key={m.id} href={toolUrl(m)} className="rounded-full border bg-background px-2.5 py-1 text-xs text-muted-foreground hover:border-foreground/30 hover:text-foreground">
                      {m.name}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="flows" className="border-y bg-card">
        <div className="container-content py-12">
          <div className="max-w-xl">
            <h2 id="flows" className="text-2xl font-semibold md:text-[32px]">
              Chain tools into Flows
            </h2>
            <p className="mt-2 text-muted-foreground">Each step hands its result to the next, on your device. Upload once, download the finished result.</p>
            <Link href="/flows" className="mt-3 inline-block text-sm font-medium underline-offset-2 hover:underline">
              Build your own
            </Link>
          </div>
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {flows.map((f) => (
              <Link key={f.id} href={`/flows/${f.id}`} className="group flex flex-col gap-3 rounded-xl border bg-background p-4 transition-colors hover:border-foreground/20">
                <span className="flex items-center justify-between gap-2 font-medium">
                  {f.name}
                  <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </span>
                <span className="flex flex-wrap items-center gap-1.5 text-xs">
                  {f.steps.map((step, i) => (
                    <span key={step.id} className="inline-flex items-center gap-1.5">
                      {i > 0 && <ArrowRight className="size-3 text-muted-foreground" />}
                      <span className="rounded-md border bg-muted px-2 py-1">{OPERATIONS.find((o) => o.id === step.operation)?.name ?? step.operation}</span>
                    </span>
                  ))}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="why" className="container-content py-14">
        <h2 id="why" className="text-2xl font-semibold md:text-[32px]">
          Why {SITE_CONFIG.name}
        </h2>
        <div className="mt-6 grid gap-8 md:grid-cols-3">
          {WHY.map((w) => (
            <div key={w.title}>
              <w.icon className="size-6" strokeWidth={1.75} />
              <h3 className="mt-3 font-sans text-base font-semibold tracking-normal">{w.title}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">{w.body}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
