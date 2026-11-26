import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSpace } from "@/spaces";
import { TOOL_MANIFESTS, getManifest } from "@/tools/registry";
import { ToolPageView } from "@/components/tools/tool-page";
import { variantMetadata } from "@/lib/seo/manifest";

// Variant pages: the same tool opened in one mode, with its own title and H1 (e.g. /work/timer/stopwatch).
export const dynamicParams = false;

export function generateStaticParams() {
  return TOOL_MANIFESTS.filter((m) => m.status !== "soon").flatMap((m) =>
    (m.seo.variants ?? []).map((v) => ({ space: m.space, tool: m.slug, variant: v.slug })),
  );
}

type Props = { params: Promise<{ space: string; tool: string; variant: string }> };

function resolve(spaceSlug: string, slug: string, variantSlug: string) {
  const tool = getManifest(spaceSlug, slug);
  const space = getSpace(spaceSlug);
  const variant = tool?.seo.variants?.find((v) => v.slug === variantSlug);
  return tool && space && variant ? { tool, space, variant } : undefined;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { space, tool, variant } = await params;
  const r = resolve(space, tool, variant);
  return r ? variantMetadata(r.tool, r.space, r.variant) : {};
}

export default async function VariantPage({ params }: Props) {
  const { space, tool, variant } = await params;
  const r = resolve(space, tool, variant);
  if (!r) notFound();
  return <ToolPageView {...r} />;
}
