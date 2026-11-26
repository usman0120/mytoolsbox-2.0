import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSpace } from "@/spaces";
import { TOOL_MANIFESTS, getManifest } from "@/tools/registry";
import { ToolPageView } from "@/components/tools/tool-page";
import { toolMetadata } from "@/lib/seo/manifest";

export const dynamicParams = false;

export function generateStaticParams() {
  return TOOL_MANIFESTS.filter((m) => m.status !== "soon").map((m) => ({ space: m.space, tool: m.slug }));
}

type Props = { params: Promise<{ space: string; tool: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { space, tool } = await params;
  const m = getManifest(space, tool);
  const s = getSpace(space);
  return m && s ? toolMetadata(m, s) : {};
}

export default async function ToolPage({ params }: Props) {
  const { space: spaceSlug, tool: slug } = await params;
  const tool = getManifest(spaceSlug, slug);
  const space = getSpace(spaceSlug);
  if (!tool || !space) notFound();
  return <ToolPageView tool={tool} space={space} />;
}
