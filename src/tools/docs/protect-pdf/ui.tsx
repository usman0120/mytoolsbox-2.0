"use client";

import { useState } from "react";
import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { loadPdfJs, SAFE_PDF_OPTIONS } from "@/lib/documents/pdfjs";
import { cn } from "@/lib/utils";
import { pdfFromPageImages, type RasterPage } from "../compress-pdf/engine";
import { protectPDF, unlockPDF, UnsupportedEncryptionError, WrongPasswordError } from "./engine";

type Mode = "protect" | "unlock";

const MODES: { id: Mode; title: string; hint: string }[] = [
  { id: "protect", title: "Protect", hint: "Ask for a password to open the PDF." },
  { id: "unlock", title: "Unlock", hint: "Remove the password from a PDF you own." },
];

/** Fallback for encryption that can't be removed directly: open with pdf.js and redraw the pages as images. */
async function unlockByRendering(file: File, password: string, progress: (m: string) => void): Promise<Uint8Array> {
  const pdfjs = await loadPdfJs();
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), password, ...SAFE_PDF_OPTIONS });
  try {
    const doc = await task.promise;
    const pages: RasterPage[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      progress(`Unlocking page ${i} of ${doc.numPages}…`);
      const page = await doc.getPage(i);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: 150 / 72 });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, viewport }).promise;
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
      if (!blob) throw new Error("This browser couldn't encode the page images.");
      pages.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), width: base.width, height: base.height });
      page.cleanup();
      canvas.width = canvas.height = 0;
    }
    return await pdfFromPageImages(pages);
  } catch (e) {
    if (e && typeof e === "object" && (e as { name?: string }).name === "PasswordException") throw new WrongPasswordError();
    throw e;
  } finally {
    await task.destroy();
  }
}

async function sample(): Promise<File> {
  const { PDFDocument, StandardFonts } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  doc.addPage([612, 792]).drawText("Sample document", { x: 60, y: 700, size: 28, font });
  return new File([(await doc.save({ useObjectStreams: false })) as BlobPart], "sample.pdf", { type: "application/pdf" });
}

export function ProtectPdfEngine() {
  const [mode, setMode] = useState<Mode>("protect");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);

  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    if (!password) throw new Error("Enter a password.");
    if (mode === "protect" && password !== confirm) throw new Error("The two passwords don't match.");
    const out: FileResult[] = [];
    for (const f of files) {
      const base = f.name.replace(/\.pdf$/i, "");
      if (mode === "protect") {
        progress("Protecting…");
        const bytes = await protectPDF(await f.arrayBuffer(), password);
        out.push({ name: `${base}-protected.pdf`, blob: new Blob([bytes as BlobPart], { type: "application/pdf" }) });
        continue;
      }
      progress("Unlocking…");
      let bytes: Uint8Array;
      try {
        bytes = await unlockPDF(await f.arrayBuffer(), password);
      } catch (e) {
        if (!(e instanceof UnsupportedEncryptionError)) throw e;
        bytes = await unlockByRendering(f, password, progress);
      }
      out.push({ name: `${base}-unlocked.pdf`, blob: new Blob([bytes as BlobPart], { type: "application/pdf" }) });
    }
    return out;
  };

  return (
    <FileTool
      noun={{ one: "PDF", many: "PDFs" }}
      accept="application/pdf,.pdf"
      multiple
      sample={sample}
      describe={async (f) => `${(f.size / 1024).toFixed(f.size < 10240 ? 1 : 0)} KB`}
      actionLabel={(n) => `${mode === "protect" ? "Protect" : "Unlock"} ${n === 1 ? "PDF" : `${n} PDFs`}`}
      run={run}
      settings={
        <div className="space-y-5">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">What do you want to do?</legend>
            <div className="grid grid-cols-2 gap-2" role="radiogroup">
              {MODES.map((m) => (
                <label
                  key={m.id}
                  className={cn(
                    "cursor-pointer rounded-lg border p-3 transition-colors duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                    mode === m.id ? "border-[var(--space)] bg-[color-mix(in_srgb,var(--space)_8%,transparent)]" : "hover:border-foreground/30",
                  )}
                >
                  <input type="radio" name="mode" className="sr-only" checked={mode === m.id} onChange={() => setMode(m.id)} />
                  <span className="block text-sm font-medium">{m.title}</span>
                  <span className="block text-[13px] leading-snug text-muted-foreground">{m.hint}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="space-y-3">
            <label className="block text-sm font-semibold">
              {mode === "protect" ? "Password" : "Current password"}
              <input
                type={show ? "text" : "password"}
                autoComplete="off"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm font-normal focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              />
            </label>
            {mode === "protect" && (
              <label className="block text-sm font-semibold">
                Repeat password
                <input
                  type={show ? "text" : "password"}
                  autoComplete="off"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm font-normal focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                />
              </label>
            )}
            <label className="flex cursor-pointer items-center gap-2 text-[13px] text-muted-foreground">
              <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="size-4 accent-[var(--space-strong)]" />
              Show password
            </label>
          </div>

          <p className="text-[13px] leading-snug text-muted-foreground">
            {mode === "protect"
              ? "Your password stays in this tab. If you lose it, the PDF can't be recovered."
              : "Only unlock files you own or have permission to open. This can't guess or crack passwords."}
          </p>
        </div>
      }
    />
  );
}
