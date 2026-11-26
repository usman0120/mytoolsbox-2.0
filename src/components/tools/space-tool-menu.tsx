"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SpaceGlyph } from "@/components/shell/space-glyph";
import type { SpaceId } from "@/spaces";
import { cn } from "@/lib/utils";

export interface MenuGroup {
  name: string;
  tools: { name: string; href: string; current: boolean }[];
}

/** Space name in the tool bar: opens every tool in the Space, grouped by category. */
export function SpaceToolMenu({ space, name, color, groups, allHref }: { space: SpaceId; name: string; color: string; groups: MenuGroup[]; allHref: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn(
          "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 text-sm font-semibold transition-colors duration-150 hover:bg-muted",
          open && "bg-muted",
        )}
        aria-label={`All ${name} tools`}
      >
        <span style={{ color }}>
          <SpaceGlyph space={space} className="size-[18px]" />
        </span>
        {name}
        <ChevronDown className={cn("size-3.5 text-muted-foreground transition-transform duration-150", open && "rotate-180")} />
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} className="max-h-[70vh] w-[min(92vw,640px)] overflow-y-auto p-3">
        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {groups.map((g) => (
            <div key={g.name}>
              <p className="mb-1 px-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{g.name}</p>
              <ul>
                {g.tools.map((t) => (
                  <li key={t.href}>
                    <Link
                      href={t.href}
                      onClick={() => setOpen(false)}
                      aria-current={t.current ? "page" : undefined}
                      className={cn("block rounded-md px-2 py-1.5 text-sm hover:bg-muted", t.current && "font-semibold")}
                    >
                      {t.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <Link href={allHref} onClick={() => setOpen(false)} className="mt-3 block border-t px-2 pt-3 text-sm font-medium hover:underline">
          All {name} tools →
        </Link>
      </PopoverContent>
    </Popover>
  );
}
