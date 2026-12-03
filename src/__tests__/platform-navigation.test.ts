import { getGuide } from "@/content/guides";
import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { FOOTER_LINKS } from "@/components/shell/site-footer";
import { SPACES, getSpace } from "@/spaces";
import { getManifest, manifestsInSpace } from "@/tools/registry";

describe("footer links", () => {
  it("every Space resolves and has featured tools", () => {
    for (const space of SPACES) {
      expect(getSpace(space.slug), space.name).toBeDefined();
      const tools = manifestsInSpace(space.id);
      expect(tools.length, space.name).toBeGreaterThan(0);
      for (const slug of space.featured.slice(0, 5)) expect(getManifest(space.slug, slug), `${space.id}/${slug}`).toBeDefined();
    }
  });
  it("bottom-row links resolve to real routes", () => {
    for (const { href } of FOOTER_LINKS) {
      const [, module, slug] = href.split("/");
      if (module === "guides" && slug) { expect(getGuide(slug), href).toBeDefined(); continue; }
      expect(existsSync(join(process.cwd(), "src/app", href, "page.tsx")), href).toBe(true);
    }
  });
});
