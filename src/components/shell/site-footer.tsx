import Link from "next/link";
import { BrandLogo } from "@/components/common/brand-logo";
import { SITE_CONFIG } from "@/config/site";
import { SPACES } from "@/spaces";
import { manifestsInSpace, toolUrl } from "@/tools/registry";
import { SpaceGlyph } from "./space-glyph";
import { spaceHref } from "./space-links";

export const FOOTER_LINKS = [
  { name: "About", href: "/about" },
  { name: "Contact", href: "/contact" },
  { name: "Privacy", href: "/privacy" },
  { name: "Terms", href: "/terms" },
  { name: "Your stuff", href: "/me" },
  { name: "Flows", href: "/flows" },
  { name: "Guides", href: "/guides" },
];

/** Server-rendered footer generated from the Space registry: 8 Spaces with their top tools, plus a slim legal row. */
export function SiteFooter() {
  return (
    <footer className="border-t bg-card pb-[calc(var(--shell-bottom-nav-height)+env(safe-area-inset-bottom))] md:pb-0">
      <div className="container-wide py-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/" className="inline-flex items-center gap-2" aria-label={`${SITE_CONFIG.name} home`}>
            <BrandLogo className="h-7" />
          </Link>
          <p className="text-sm text-muted-foreground">Get small jobs done. Free, private, files stay on your device.</p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-4">
          {SPACES.map((s) => {
            const all = manifestsInSpace(s.id);
            const top = s.featured.map((slug) => all.find((m) => m.slug === slug)).filter((m) => m !== undefined).slice(0, 3);
            return (
              <nav key={s.id} aria-label={`${s.name} tools`}>
                <h2 className="mb-1.5 font-sans text-[13px] font-semibold tracking-normal">
                  <Link prefetch={false} href={spaceHref(s.id)} className="inline-flex items-center gap-2 text-foreground hover:underline">
                    <span style={{ color: s.color }} className="inline-flex">
                      <SpaceGlyph space={s.id} className="size-4" />
                    </span>
                    {s.name}
                  </Link>
                </h2>
                <ul>
                  {top.map((m) => (
                    <li key={m.id}>
                      <Link prefetch={false} href={toolUrl(m)} className="inline-block text-[13px] leading-6 text-muted-foreground hover:text-foreground">
                        {m.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            );
          })}
        </div>

        <div className="mt-5 flex flex-col gap-3 border-t pt-4 text-[13px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {SITE_CONFIG.name}. No ads, no paywalls.
          </p>
          <nav aria-label="Site" className="flex flex-wrap gap-x-5 gap-y-2">
            {FOOTER_LINKS.map((l) => (
              <Link key={l.href} prefetch={false} href={l.href} className="hover:text-foreground">
                {l.name}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
