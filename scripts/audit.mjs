// Lighthouse audit (mobile + desktop) for key pages. Usage: node scripts/audit.mjs [baseUrl] [--details]
import { existsSync } from "node:fs";
import { launch } from "chrome-launcher";
import lighthouse, { desktopConfig } from "lighthouse";

const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
if (!process.env.CHROME_PATH && existsSync(EDGE)) process.env.CHROME_PATH = EDGE;

const base = process.argv.find((a) => a.startsWith("http")) ?? process.env.AUDIT_URL ?? "http://localhost:3220";
const details = process.argv.includes("--details");
const paths = ["/", "/docs", "/docs/compress-pdf", "/dev/json-formatter", "/calc/bmi-calculator", "/ai/math-solver", "/flows", "/docs/edit-pdf"];
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);

const chrome = await launch({ chromeFlags: ["--headless=new", "--no-sandbox"] });
const pad = (s, n) => String(s).padEnd(n);
console.log(pad("path", 24), pad("form", 8), "perf  a11y  seo   bp");
let failed = false;
for (const p of paths.filter((x) => !only || x === only)) {
  for (const form of ["mobile", "desktop"]) {
    const r = await lighthouse(base + p, { port: chrome.port, output: "json", logLevel: "error", onlyCategories: ["performance", "accessibility", "seo", "best-practices"] }, form === "desktop" ? desktopConfig : undefined);
    const lhr = r.lhr;
    const s = (k) => Math.round((lhr.categories[k].score ?? 0) * 100);
    const [perf, a11y, seo, bp] = [s("performance"), s("accessibility"), s("seo"), s("best-practices")];
    if (perf < 95 || a11y < 95 || seo < 95) failed = true;
    console.log(pad(p, 24), pad(form, 8), pad(perf, 5), pad(a11y, 5), pad(seo, 5), bp);
    if (details || perf < 95 || a11y < 95 || seo < 95) {
      for (const a of Object.values(lhr.audits)) {
        if (a.score !== null && a.score < 0.9 && a.scoreDisplayMode !== "informative" && a.scoreDisplayMode !== "manual")
          console.log("   -", a.id, a.displayValue ?? "", a.numericValue ? Math.round(a.numericValue) : "");
      }
      const m = lhr.audits;
      console.log(`   LCP ${m["largest-contentful-paint"].displayValue} TBT ${m["total-blocking-time"].displayValue} CLS ${m["cumulative-layout-shift"].displayValue}`);
    }
  }
}
await chrome.kill();
process.exit(failed ? 1 : 0);
