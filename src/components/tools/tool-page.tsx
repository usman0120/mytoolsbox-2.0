import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import type { Space } from "@/spaces";
import { getManifestById, toolUrl } from "@/tools/registry";
import type { ToolManifest } from "@/tools/types";
import { ToolUi } from "@/tools/ui-registry";
import { Breadcrumbs } from "@/components/tools/breadcrumbs";
import { FaqList } from "@/components/tools/faq-list";
import { ToolActions } from "@/components/tools/tool-actions";
import { ToolSurface } from "@/components/tools/tool-surface";
import { SpaceToolBar } from "@/components/tools/space-tool-bar";
import { compactCatalog } from "@/tools/catalog";
import { manifestsInSpace } from "@/tools/registry";
import { READY_MADE_FLOWS } from "@/flows/presets";
import { breadcrumbLd, faqLd, jsonLd, toolLd } from "@/lib/seo/manifest";

/** Privacy line that matches what the tool actually does (finalization finding 2). */
function privacyNote(tool: { engine: string; template: string }): string {
  if (tool.engine === "ai") return "Your request is sent to our AI provider to write the answer. Don't include passwords or sensitive personal details.";
  if (tool.template === "file") return "Files stay on this device. They are opened in this browser tab and never uploaded.";
  return "Runs in your browser; nothing you type is sent anywhere.";
}

type Variant = NonNullable<ToolManifest["seo"]["variants"]>[number];

/**
 * File/text tool template (blueprint S5): working tool above the fold, help and links below.
 * A variant page (/{space}/{tool}/{variant}) is the same tool with its own H1 and a preset.
 */
export function ToolPageView({ tool, space, variant }: { tool: ToolManifest; space: Space; variant?: Variant }) {

  const category = space.categories.find((c) => c.id === tool.category);
  // Result rail: same-category tools, and ready-made Flows that start from this tool's input type.
  const siblings = manifestsInSpace(space.id)
    .filter((m) => m.category === tool.category && m.id !== tool.id)
    .slice(0, 5)
    .map((m) => ({ name: m.name, url: toolUrl(m) }));
  const inputTypes = new Set<string>(tool.input.map((p) => p.type));
  const flows = READY_MADE_FLOWS.filter((f) => inputTypes.has(f.input))
    .slice(0, 3)
    .map((f) => ({ name: f.name, url: `/flows/${f.id}` }));
  // Related: the manifest's picks, topped up with same-category tools to a compact grid of six.
  const related = [...tool.related.map(getManifestById).filter((m) => m !== undefined)];
  for (const m of manifestsInSpace(space.id)) {
    if (related.length >= 6) break;
    if (m.id !== tool.id && m.category === tool.category && !related.some((r) => r.id === m.id)) related.push(m);
  }
  const crumbs = [
    { name: "Home", path: "/" },
    { name: space.name, path: `/${space.slug}` },
    ...(category ? [{ name: category.name, path: `/${space.slug}/c/${category.id}` }] : []),
    { name: tool.name, path: toolUrl(tool) },
    ...(variant ? [{ name: variant.h1, path: `${toolUrl(tool)}/${variant.slug}` }] : []),
  ];

  return (
    <div
      className="space-scope"
      style={{ "--space": space.color, "--space-strong": space.strong, "--space-strong-foreground": space.strongForeground } as React.CSSProperties}
    >
      <SpaceToolBar space={space} current={tool} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd([...toolLd(tool), faqLd(tool.faq), breadcrumbLd(crumbs)]) }}
      />

      <div className="container-wide pt-5">
        <Breadcrumbs items={crumbs} />
        <header className="mt-4 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="min-w-0">
            <h1 className="text-[26px] leading-tight font-bold md:text-[32px]">{variant?.h1 ?? tool.seo.h1}</h1>
            <p className="mt-1.5 text-muted-foreground">{variant?.tagline ?? tool.tagline}</p>
          </div>
          <div className="flex items-center gap-2">
            {tool.engine === "client" && tool.template === "file" && (
              <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium text-muted-foreground">
                <ShieldCheck className="size-3.5 text-success" />
                Processed on your device
              </span>
            )}
            <ToolActions toolId={tool.id} name={tool.name} />
          </div>
        </header>
      </div>

      <section aria-label={tool.name} className="tool-surface container-wide mt-5">
        <ToolSurface toolId={tool.id} next={compactCatalog()} siblings={siblings} flows={flows}>
          <ToolUi id={tool.id} name={tool.name} preset={variant?.presetId} />
        </ToolSurface>
      </section>

      <div className="container-content mt-10 space-y-10 pb-16 md:mt-16 md:space-y-16">
        {tool.howTo && (
          <section>
            <h2 className="mb-5 text-2xl font-semibold">{tool.howToTitle ?? `How to use ${tool.name}`}</h2>
            <ol className="grid gap-x-8 gap-y-3 md:grid-cols-3">
              {tool.howTo.map((step, i) => (
                <li key={step} className="flex gap-3">
                  <span className="tabular flex size-7 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--space)_16%,transparent)] text-sm font-semibold">
                    {i + 1}
                  </span>
                  <span className="pt-0.5 text-[15px] leading-6">{step}</span>
                </li>
              ))}
            </ol>
            {tool.template !== "file" && (
              <p className="mt-5 flex gap-2 text-sm text-muted-foreground">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" />
                {privacyNote(tool)}
              </p>
            )}
          </section>
        )}

        <section>
          <h2 className="mb-4 text-2xl font-semibold">Questions</h2>
          <FaqList items={tool.faq} />
        </section>

        {related.length > 0 && (
          <section>
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <h2 className="text-2xl font-semibold">Related tools</h2>
              <Link href={`/${space.slug}`} className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                All {space.name} tools
              </Link>
            </div>
            <ul className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => (
                <li key={r.id}>
                  <Link href={toolUrl(r)} className="block h-full rounded-xl border bg-card p-4 transition-[border-color] duration-150 hover:border-foreground/30">
                    <span className="block font-medium">{r.name}</span>
                    <span className="mt-1 line-clamp-2 block text-sm text-muted-foreground">{r.tagline}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
