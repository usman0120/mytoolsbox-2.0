import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFObject,
  PDFRawStream,
  PDFRef,
  PDFString,
} from "pdf-lib";
import { AlreadyEncryptedError, RC4, encodePasswordLegacy, encryptPDF, md5 } from "@pdfsmaller/pdf-encrypt-lite";

/** Thrown by unlockPDF when the password doesn't open the file. */
export class WrongPasswordError extends Error {
  constructor() {
    super("That password doesn't open this PDF.");
    this.name = "WrongPasswordError";
  }
}

/** Thrown when the file uses encryption this engine can't remove directly (AES or compressed object streams). */
export class UnsupportedEncryptionError extends Error {
  constructor(message = "This PDF uses a newer kind of encryption.") {
    super(message);
    this.name = "UnsupportedEncryptionError";
  }
}

/** Adds an open password (RC4 128-bit). The password is only used in this browser tab. */
export async function protectPDF(input: Uint8Array | ArrayBuffer, password: string): Promise<Uint8Array> {
  if (!password) throw new Error("Enter a password.");
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  try {
    return await encryptPDF(bytes, password);
  } catch (e) {
    if (e instanceof AlreadyEncryptedError) throw new Error("This PDF is already password protected. Unlock it first.");
    throw e;
  }
}

const PAD = Uint8Array.from([
  0x28, 0xbf, 0x4e, 0x5e, 0x4e, 0x75, 0x8a, 0x41, 0x64, 0x00, 0x4e, 0x56, 0xff, 0xfa, 0x01, 0x08, 0x2e, 0x2e, 0x00, 0xb6, 0xd0, 0x68, 0x3e, 0x80, 0x2f, 0x0c,
  0xa9, 0xfe, 0x64, 0x53, 0x69, 0x7a,
]);

const concat = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
};

const stringBytes = (obj: PDFObject | undefined): Uint8Array => {
  if (obj instanceof PDFString || obj instanceof PDFHexString) return obj.asBytes();
  throw new UnsupportedEncryptionError("This PDF's encryption data couldn't be read.");
};

const sameBytes = (a: Uint8Array, b: Uint8Array, n: number) => {
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return false;
  return true;
};

/** Standard security handler, revisions 2 and 3 (RC4 40 to 128 bit). Returns the file key if the user password is right. */
function deriveKey(enc: PDFDict, id0: Uint8Array, password: string): Uint8Array {
  const v = (enc.lookup(PDFName.of("V")) as PDFNumber | undefined)?.asNumber() ?? 0;
  const r = (enc.lookup(PDFName.of("R")) as PDFNumber | undefined)?.asNumber() ?? 0;
  if (v > 2 || r > 3 || r < 2) throw new UnsupportedEncryptionError();
  const lengthBits = (enc.lookup(PDFName.of("Length")) as PDFNumber | undefined)?.asNumber() ?? 40;
  const n = r === 2 ? 5 : Math.min(16, Math.max(5, lengthBits / 8));
  const o = stringBytes(enc.lookup(PDFName.of("O")));
  const u = stringBytes(enc.lookup(PDFName.of("U")));
  const p = (enc.lookup(PDFName.of("P")) as PDFNumber).asNumber() >>> 0;
  const pBytes = Uint8Array.of(p & 255, (p >>> 8) & 255, (p >>> 16) & 255, (p >>> 24) & 255);

  let pw: Uint8Array;
  try {
    pw = encodePasswordLegacy(password);
  } catch {
    throw new WrongPasswordError();
  }
  const padded = concat(pw, PAD).slice(0, 32);
  let hash = md5(concat(padded, o.slice(0, 32), pBytes, id0));
  if (r >= 3) for (let i = 0; i < 50; i++) hash = md5(hash.slice(0, n));
  const key = hash.slice(0, n);

  let ok: boolean;
  if (r === 2) {
    ok = sameBytes(new RC4(key).process(PAD), u, 32);
  } else {
    let x = new RC4(key).process(md5(concat(PAD, id0)));
    for (let i = 1; i <= 19; i++) x = new RC4(key.map((b) => b ^ i)).process(x);
    ok = sameBytes(x, u, 16);
  }
  if (!ok) throw new WrongPasswordError();
  return key;
}

/**
 * Removes the password from an RC4-encrypted PDF without re-rendering it: every string and stream is decrypted
 * and the /Encrypt entry is dropped, so text stays selectable. Throws WrongPasswordError for a bad password and
 * UnsupportedEncryptionError for AES files or files that pack objects into compressed streams (callers can
 * fall back to a page-image copy).
 */
export async function unlockPDF(input: Uint8Array | ArrayBuffer, password: string): Promise<Uint8Array> {
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(input, { ignoreEncryption: true, updateMetadata: false });
  } catch {
    throw new UnsupportedEncryptionError("This PDF's structure is compressed, so it can't be unlocked directly.");
  }
  const ctx = doc.context;
  const encRef = ctx.trailerInfo.Encrypt;
  if (!encRef) throw new Error("This PDF isn't password protected.");
  const enc = ctx.lookup(encRef, PDFDict);
  const filter = enc.lookup(PDFName.of("Filter"));
  if (!(filter instanceof PDFName) || filter.decodeText() !== "Standard") throw new UnsupportedEncryptionError();
  const ids = ctx.lookup(ctx.trailerInfo.ID);
  const id0 = ids instanceof PDFArray && ids.size() ? stringBytes(ids.lookup(0)) : new Uint8Array(0);
  const fileKey = deriveKey(enc, id0, password);

  const objectKey = (ref: PDFRef) => {
    const n = ref.objectNumber;
    const g = ref.generationNumber;
    const ext = Uint8Array.of(n & 255, (n >> 8) & 255, (n >> 16) & 255, g & 255, (g >> 8) & 255);
    return md5(concat(fileKey, ext)).slice(0, Math.min(fileKey.length + 5, 16));
  };

  const decryptValue = (obj: PDFObject, key: Uint8Array): PDFObject => {
    if (obj instanceof PDFString || obj instanceof PDFHexString) {
      return PDFHexString.of(Array.from(new RC4(key).process(obj.asBytes()), (b) => b.toString(16).padStart(2, "0")).join(""));
    }
    if (obj instanceof PDFArray) {
      for (let i = 0; i < obj.size(); i++) obj.set(i, decryptValue(obj.get(i), key));
    } else if (obj instanceof PDFDict) {
      for (const [k, v] of obj.entries()) obj.set(k, decryptValue(v, key));
    }
    return obj;
  };

  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (ref === encRef || obj === enc) continue;
    const key = objectKey(ref);
    if (obj instanceof PDFRawStream) {
      const type = obj.dict.get(PDFName.of("Type"));
      if (type === PDFName.of("XRef")) continue;
      if (type === PDFName.of("ObjStm")) throw new UnsupportedEncryptionError();
      decryptValue(obj.dict, key);
      (obj as { contents: Uint8Array }).contents = new RC4(key).process(obj.contents);
    } else if (obj instanceof PDFDict || obj instanceof PDFArray || obj instanceof PDFString || obj instanceof PDFHexString) {
      const next = decryptValue(obj, key);
      if (next !== obj) ctx.assign(ref, next);
    }
  }
  // The trailer's own entries aren't encrypted; only the /Encrypt link needs to go.
  delete (ctx.trailerInfo as { Encrypt?: unknown }).Encrypt;
  if (encRef instanceof PDFRef) ctx.delete(encRef);
  return doc.save();
}
