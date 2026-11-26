import Link from "next/link";
import type { Space } from "@/spaces";
import { manifestsInSpace, toolUrl } from "@/tools/registry";
import type { ToolManifest } from "@/tools/types";
import { cn } from "@/lib/utils";
import { spaceHref } from "@/components/shell/space-links";
import { SpaceToolMenu, type MenuGroup } from "./space-tool-menu";

const MAX_TABS = 8;

/**
 * Sibling tabs: the current tool, the Space's featured tools, then the first tools of each category in turn,
 * so every category is represented before any gets a second tab.
 */
function siblingTabs(space: Space, tools: ToolManifest[], current: ToolManifest): ToolManifest[] {
  const out: ToolManifest[] = [];
  const add = (t?: ToolManifest) => t && !out.includes(t) && out.length < MAX_TABS && out.push(t);
  // The current tool leads unless it is already featured, so it's visible without scrolling on phones.
  if (!space.featured.includes(current.slug)) add(current);
  space.featured.forEach((slug) => add(tools.find((t) => t.slug === slug)));
  const byCat = space.categories.map((c) => tools.filter((t) => t.category === c.id));
  for (let i = 0; out.length < MAX_TABS && byCat.some((g) => g[i]); i++) byCat.forEach((g) => add(g[i]));
  return out;
}

/**
 * Space tool bar (finalization section 6): sticky under the header on every tool page. The Space name opens every
 * tool in the Space by category; the tabs are the most useful siblings, the current one underlined in the Space colour.
 */
export function SpaceToolBar({ space, current }: { space: Space; current: ToolManifest }) {
  const tools = manifestsInSpace(space.id);
  const tabs = siblingTabs(space, tools, current);
  const groups: MenuGroup[] = space.categories
    .map((c) => ({ name: c.name, tools: tools.filter((t) => t.category === c.id).map((t) => ({ name: t.name, href: toolUrl(t), current: t.id === current.id })) }))
    .filter((g) => g.tools.length);
  const allHref = spaceHref(space.id);

  return (
    <nav
      aria-label={`${space.name} tools`}
      className="sticky top-[var(--shell-header-height)] z-30 h-11 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80"
    >
      <div className="container-wide flex h-full items-center gap-1">
        <SpaceToolMenu space={space.id} name={space.name} color={space.color} groups={groups} allHref={allHref} />
        <span className="mx-1 h-5 w-px shrink-0 bg-border" aria-hidden />
        <ul className="flex h-full min-w-0 flex-1 items-stretch gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {tabs.map((t) => {
            const active = t.id === current.id;
            return (
              <li key={t.id} className="flex">
                <Link
                  href={toolUrl(t)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center border-b-2 px-2.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-150",
                    active ? "border-[var(--space)] text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t.name}
                </Link>
              </li>
            );
          })}
          <li className="flex">
            <Link href={allHref} className="flex items-center px-2.5 text-[13px] font-medium whitespace-nowrap text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              All {space.name} tools
            </Link>
          </li>
        </ul>
      </div>
    </nav>
  );
}
