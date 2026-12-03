import type { ToolManifest } from "@/tools/types";

const manifest: ToolManifest = {
  id: "docs.protect-pdf",
  space: "docs",
  category: "secure",
  slug: "protect-pdf",
  name: "Protect or Unlock PDF",
  tagline: "Add a password to a PDF, or remove one you know.",
  keywords: ["protect pdf", "password protect pdf", "encrypt pdf", "unlock pdf", "remove pdf password", "add password to pdf", "decrypt pdf"],
  synonyms: ["lock pdf", "secure pdf", "pdf password", "remove password from pdf"],
  jobs: ["put a password on a pdf", "remove the password from my pdf", "send a pdf securely", "unlock a pdf I own"],
  template: "file",
  input: [{ type: "pdf", accept: ["application/pdf"] }],
  output: [{ type: "pdf", accept: ["application/pdf"] }],
  engine: "client",
  seo: {
    title: "Protect or Unlock PDF – Add or Remove Password",
    description: "Password protect a PDF so it asks for a password to open, or unlock one you own by entering its password. Free and private; nothing leaves your device.",
    h1: "Protect or unlock a PDF",
  },
  howTo: [
    "Open a PDF and choose Protect or Unlock.",
    "Type the password to set, or the password the file currently has.",
    "Download the protected or unlocked PDF.",
  ],
  faq: [
    { q: "Is my password sent anywhere?", a: "No. The password is used only in this browser tab to lock or unlock the file. Neither the PDF nor the password is uploaded." },
    { q: "How strong is the protection?", a: "Files use standard 128-bit password encryption that every PDF reader understands. Choose a long, unique password; if you lose it, it can't be recovered." },
    { q: "Can I unlock any PDF?", a: "Only if you know its password. This tool doesn't guess or crack passwords, so use it only on files you own or have permission to open." },
    { q: "Why did my unlocked PDF turn into page images?", a: "Some newer encryption types can't be removed directly. In that case the pages are redrawn as images, so the file opens freely but its text can no longer be selected." },
    { q: "Does protecting a PDF change its content?", a: "No. Pages, text and images stay the same; only the encryption is added." },
  ],
  related: ["docs.compress-pdf", "docs.merge-pdf", "docs.sign-pdf", "docs.watermark-pdf"],
  status: "live",
  offline: true,
};

export default manifest;
