import type { ToolManifest } from "@/tools/types";

const manifest: ToolManifest = {
  id: "dev.docs-generator",
  space: "dev",
  category: "docs-diagrams",
  slug: "docs-generator",
  name: "Docs Generator",
  tagline: "Write code comments or API docs from your source.",
  keywords: ["documentation generator", "code documentation", "jsdoc generator", "docstring generator", "api documentation", "openapi generator", "api docs"],
  synonyms: ["doc generator", "code documentation", "api docs", "openapi generator"],
  jobs: ["document a function", "write JSDoc or docstrings", "document API endpoints", "draft an OpenAPI spec"],
  template: "ai",
  input: [],
  output: [{ type: "markdown", accept: ["text/markdown"] }],
  engine: "ai",
  aiTask: "general",
  seo: {
    title: "AI Docs Generator – Code Comments and API Docs",
    description: "Generate JSDoc, docstrings and API reference docs from your code with AI, with an offline fallback when AI is busy. Free daily AI allowance, no sign-up.",
    h1: "Docs Generator",
    variants: [
      {
        slug: "api-docs",
        presetId: "api",
        title: "AI API Documentation Generator",
        h1: "API Documentation Generator",
        tagline: "Document endpoints, parameters and responses.",
        description: "Paste a route handler and get endpoint docs in Markdown or an OpenAPI draft, with parameters and responses. Free daily AI allowance, no sign-up.",
      },
    ],
  },
  howTo: [
    "Pick Code comments or API docs.",
    "Paste your code and choose the style.",
    "Generate, then copy the docs.",
  ],
  faq: [
    { q: "Which comment styles are supported?", a: "JSDoc, Python docstrings, GoDoc, Javadoc and more. Pick Auto to match the language." },
    { q: "Can it produce OpenAPI?", a: "Yes. In API docs, choose OpenAPI to get a draft spec you can refine." },
    { q: "Where is my code sent?", a: "To our AI provider to write the docs. Don't paste secrets or credentials." },
    { q: "What if AI is unavailable?", a: "It falls back to an offline code analyzer that still lists functions, parameters and endpoints." },
    { q: "Is it free?", a: "Yes, within a daily AI allowance per device. No sign-up." },
  ],
  related: ["dev.markdown-editor", "dev.error-explainer", "dev.regex-tester", "dev.json-formatter"],
  legacySlugs: ["ai-doc-generator"],
  status: "live",
  offline: false,
};

export default manifest;
