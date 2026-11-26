// Edit PDF engine: applies highlights, text, shapes, images and signatures to a PDF with pdf-lib.
// Pure TS (no DOM), so it runs in workers and Vitest. Positions are fractions (0–1) of the page as
// displayed, origin top-left; they are mapped to PDF user space, including pages rotated 90/180/270.
import { PDFDocument, StandardFonts, degrees, rgb, type PDFPage } from "pdf-lib";

export type EditKind = "highlight" | "text" | "rect" | "ellipse" | "line" | "image";

interface Base {
  id: string;
  /** 0-based page index. */
  page: number;
}

/** A box in display fractions: x/y top-left, w/h size. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type PdfEdit =
  | (Base & Box & { kind: "highlight"; color: string })
  | (Base & Box & { kind: "rect" | "ellipse"; color: string; strokeWidth: number })
  | (Base & { kind: "line"; x1: number; y1: number; x2: number; y2: number; color: string; strokeWidth: number })
  /** `size` is the font size as a fraction of the displayed page height. */
  | (Base & { kind: "text"; x: number; y: number; text: string; size: number; color: string })
  | (Base & Box & { kind: "image"; data: Uint8Array; mime: "image/png" | "image/jpeg" });

export interface PageGeometry {
  /** Unrotated page size in PDF points. */
  width: number;
  height: number;
  /** Page rotation, normalized to 0, 90, 180 or 270. */
  rotation: number;
}

export function normalizeRotation(angle: number): number {
  return (((Math.round(angle / 90) * 90) % 360) + 360) % 360;
}

/** Displayed page size in points (width and height swap on 90/270). */
export function displaySize(g: PageGeometry): { width: number; height: number } {
  return g.rotation % 180 === 0 ? { width: g.width, height: g.height } : { width: g.height, height: g.width };
}

/** Maps a displayed point (fractions, origin top-left) to PDF user space (points, origin bottom-left). */
export function toUserSpace(g: PageGeometry, fx: number, fy: number): { x: number; y: number } {
  const d = displaySize(g);
  const dx = fx * d.width;
  const dy = fy * d.height;
  switch (g.rotation) {
    case 90:
      return { x: dy, y: dx };
    case 180:
      return { x: g.width - dx, y: dy };
    case 270:
      return { x: g.width - dy, y: g.height - dx };
    default:
      return { x: dx, y: g.height - dy };
  }
}

/** An axis-aligned display box as a user-space rectangle (rotations are multiples of 90°, so it stays axis-aligned). */
export function boxToUserRect(g: PageGeometry, b: Box): { x: number; y: number; width: number; height: number } {
  const a = toUserSpace(g, b.x, b.y);
  const c = toUserSpace(g, b.x + b.w, b.y + b.h);
  return { x: Math.min(a.x, c.x), y: Math.min(a.y, c.y), width: Math.abs(c.x - a.x), height: Math.abs(c.y - a.y) };
}

export function hexToRgb(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  const n = m ? parseInt(m[1], 16) : 0;
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Keeps a box inside the page and at a usable minimum size. */
export function normalizeBox(b: Box, min = 0.005): Box {
  const x = clamp01(Math.min(b.x, b.x + b.w));
  const y = clamp01(Math.min(b.y, b.y + b.h));
  const w = Math.max(min, Math.min(Math.abs(b.w), 1 - x));
  const h = Math.max(min, Math.min(Math.abs(b.h), 1 - y));
  return { x, y, w, h };
}

function geometry(page: PDFPage): PageGeometry {
  const { width, height } = page.getSize();
  return { width, height, rotation: normalizeRotation(page.getRotation().angle) };
}

/** Applies every edit and returns the saved PDF. Throws for an encrypted PDF or an edit on a missing page. */
export async function applyEdits(pdf: Uint8Array | ArrayBuffer, edits: PdfEdit[]): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdf);
  const pages = doc.getPages();
  const font = edits.some((e) => e.kind === "text") ? await doc.embedFont(StandardFonts.Helvetica) : null;

  for (const e of edits) {
    const page = pages[e.page];
    if (!page) throw new Error(`Page ${e.page + 1} doesn't exist in this PDF.`);
    const g = geometry(page);
    const d = displaySize(g);

    switch (e.kind) {
      case "highlight": {
        page.drawRectangle({ ...boxToUserRect(g, e), color: hexToRgb(e.color), opacity: 0.35 });
        break;
      }
      case "rect": {
        page.drawRectangle({ ...boxToUserRect(g, e), borderColor: hexToRgb(e.color), borderWidth: e.strokeWidth });
        break;
      }
      case "ellipse": {
        const r = boxToUserRect(g, e);
        page.drawEllipse({
          x: r.x + r.width / 2,
          y: r.y + r.height / 2,
          xScale: r.width / 2,
          yScale: r.height / 2,
          borderColor: hexToRgb(e.color),
          borderWidth: e.strokeWidth,
        });
        break;
      }
      case "line": {
        page.drawLine({
          start: toUserSpace(g, e.x1, e.y1),
          end: toUserSpace(g, e.x2, e.y2),
          color: hexToRgb(e.color),
          thickness: e.strokeWidth,
        });
        break;
      }
      case "text": {
        const size = Math.max(4, e.size * d.height);
        // Baseline-left of the first line sits one font size below the clicked point.
        const lines = e.text.split(/\r?\n/);
        lines.forEach((line, i) => {
          const at = toUserSpace(g, e.x, e.y + (size * (1 + i * 1.2)) / d.height);
          page.drawText(line, { x: at.x, y: at.y, size, font: font!, color: hexToRgb(e.color), rotate: degrees(g.rotation) });
        });
        break;
      }
      case "image": {
        const img = e.mime === "image/png" ? await doc.embedPng(e.data) : await doc.embedJpg(e.data);
        // Anchor at the image's displayed bottom-left corner and turn it with the page so it reads upright.
        const at = toUserSpace(g, e.x, e.y + e.h);
        page.drawImage(img, { x: at.x, y: at.y, width: e.w * d.width, height: e.h * d.height, rotate: degrees(g.rotation) });
        break;
      }
    }
  }
  return doc.save();
}
