"use client";

// "Your stuff" (docs/finalization.md section 4): everything a visitor keeps lives in IndexedDB on this device.
// No accounts and no server copy. Backup and restore move it between browsers.
import { create } from "zustand";
import type { SpaceId } from "@/spaces";
import { toManifestId } from "./ids";

export interface Prefs {
  theme: "system" | "light" | "dark";
  units: "metric" | "imperial";
  defaultSpace: SpaceId | "";
  aiTone: "simple" | "standard" | "detailed";
}

export interface HistoryEntry {
  id: string;
  toolId: string;
  at: number;
}

export interface SavedItem {
  id: string;
  kind: "ai" | "text" | "calc" | "design" | "diagram";
  title: string;
  toolId: string;
  content: string;
  createdAt: number;
  updatedAt: number;
}

export const DEFAULT_PREFS: Prefs = { theme: "system", units: "metric", defaultSpace: "", aiTone: "standard" };
export const MAX_FAVORITES = 100;
const MAX_HISTORY = 300;
const MAX_ITEM_BYTES = 5 * 1024 * 1024;
/** Show the "Back up your stuff" reminder once this many items are saved. */
export const BACKUP_REMINDER_AT = 20;
export const SCHEMA_VERSION = 1;

// ---------------------------------------------------------------------------
// IndexedDB
// ---------------------------------------------------------------------------

const DB_NAME = "mytoolsbox-workspace";
type StoreName = "kv" | "history" | "items";
let dbPromise: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        db.createObjectStore("kv");
        db.createObjectStore("history", { keyPath: "id" }).createIndex("at", "at");
        db.createObjectStore("items", { keyPath: "id" }).createIndex("updatedAt", "updatedAt");
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error ?? new Error("Storage isn't available in this browser."));
      };
    });
  }
  return dbPromise;
}

function tx<T>(store: StoreName, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest | void): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(store, mode);
        const req = fn(t.objectStore(store));
        t.oncomplete = () => resolve((req ? req.result : undefined) as T);
        t.onerror = () => reject(t.error ?? new Error("Couldn't save in this browser (storage full or blocked)."));
        t.onabort = () => reject(t.error ?? new Error("Couldn't save in this browser."));
      }),
  );
}

const kvGet = <T>(key: string) => tx<T | undefined>("kv", "readonly", (s) => s.get(key));
const kvSet = (key: string, value: unknown) => tx<void>("kv", "readwrite", (s) => s.put(value, key));
const all = <T>(store: StoreName) => tx<T[]>(store, "readonly", (s) => s.getAll());
const uid = () => (crypto.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`);

/** Ask the browser not to evict our data under storage pressure (once). */
async function persist() {
  try {
    if (!(await kvGet<boolean>("persistAsked")) && navigator.storage?.persist) {
      await navigator.storage.persist();
      await kvSet("persistAsked", true);
    }
  } catch {
    // Not supported: data still saves, just without the eviction guarantee.
  }
}

// ---------------------------------------------------------------------------
// One-time import of favourites and history kept in localStorage by earlier versions.
// ---------------------------------------------------------------------------

const LEGACY_FAV = "mtb.favorites.v1";
const LEGACY_HISTORY = "mtb.history.v1";

async function importLegacyLocal() {
  if (await kvGet<boolean>("legacyLocalImported")) return;
  try {
    const fav = JSON.parse(localStorage.getItem(LEGACY_FAV) ?? "[]") as string[];
    const hist = JSON.parse(localStorage.getItem(LEGACY_HISTORY) ?? "[]") as HistoryEntry[];
    if (fav.length || hist.length) {
      await importData({ favorites: fav.map((f) => toManifestId(f) ?? f), history: hist.map((h) => ({ ...h, toolId: toManifestId(h.toolId) ?? h.toolId })) });
    }
  } catch {
    // Nothing to import.
  }
  await kvSet("legacyLocalImported", true);
}

// ---------------------------------------------------------------------------
// Client state (favourites and preferences are read on every page, so they live in memory too)
// ---------------------------------------------------------------------------

interface WorkspaceState {
  ready: boolean;
  error: string | null;
  favorites: string[];
  prefs: Prefs;
  load: () => Promise<void>;
  toggleFavorite: (id: string) => Promise<boolean>;
  setPrefs: (patch: Partial<Prefs>) => Promise<void>;
  recordVisit: (id: string) => void;
}

export const useWorkspace = create<WorkspaceState>((set, get) => ({
  ready: false,
  error: null,
  favorites: [],
  prefs: DEFAULT_PREFS,

  async load() {
    try {
      await importLegacyLocal();
      const [favorites, prefs] = await Promise.all([kvGet<string[]>("favorites"), kvGet<Partial<Prefs>>("prefs")]);
      if ((await kvGet<number>("schemaVersion")) !== SCHEMA_VERSION) await kvSet("schemaVersion", SCHEMA_VERSION);
      set({ ready: true, error: null, favorites: favorites ?? [], prefs: { ...DEFAULT_PREFS, ...prefs } });
    } catch (e) {
      set({ ready: true, error: e instanceof Error ? e.message : "Storage isn't available in this browser." });
    }
  },

  async toggleFavorite(id) {
    const { favorites } = get();
    const on = !favorites.includes(id);
    if (on && favorites.length >= MAX_FAVORITES) throw new Error(`You can keep up to ${MAX_FAVORITES} favourites.`);
    const next = on ? [id, ...favorites] : favorites.filter((f) => f !== id);
    set({ favorites: next });
    try {
      await kvSet("favorites", next);
      if (on) void persist();
    } catch (e) {
      set({ favorites });
      throw e;
    }
    return on;
  },

  async setPrefs(patch) {
    const prefs = { ...get().prefs, ...patch };
    set({ prefs });
    await kvSet("prefs", prefs);
  },

  recordVisit(toolId) {
    void (async () => {
      const entry: HistoryEntry = { id: uid(), toolId, at: Date.now() };
      await tx("history", "readwrite", (s) => void s.put(entry));
      // Keep the last MAX_HISTORY entries; trim occasionally.
      if (Math.random() < 0.05) {
        const list = (await all<HistoryEntry>("history")).sort((a, b) => b.at - a.at);
        const extra = list.slice(MAX_HISTORY);
        if (extra.length) await tx("history", "readwrite", (s) => void extra.forEach((h) => s.delete(h.id)));
      }
    })().catch(() => {});
  },
}));

// ---------------------------------------------------------------------------
// History and saved items
// ---------------------------------------------------------------------------

export async function listHistory(max = 50): Promise<HistoryEntry[]> {
  const list = await all<HistoryEntry>("history").catch(() => []);
  return list.sort((a, b) => b.at - a.at).slice(0, max);
}

export function clearAllHistory(): Promise<void> {
  return tx<void>("history", "readwrite", (s) => void s.clear());
}

export async function listItems(): Promise<SavedItem[]> {
  const list = await all<SavedItem>("items");
  return list.sort((a, b) => b.updatedAt - a.updatedAt);
}

function checkSize(content: string) {
  if (new Blob([content]).size > MAX_ITEM_BYTES) throw new Error("That result is too large to save (5 MB max). Download it instead.");
}

export async function saveItem(item: Pick<SavedItem, "kind" | "title" | "toolId" | "content">): Promise<string> {
  checkSize(item.content);
  const now = Date.now();
  const id = uid();
  await tx("items", "readwrite", (s) => void s.put({ ...item, id, title: item.title.slice(0, 200), createdAt: now, updatedAt: now }));
  void persist();
  return id;
}

export function getItem(id: string): Promise<SavedItem | null> {
  return tx<SavedItem | undefined>("items", "readonly", (s) => s.get(id)).then((v) => v ?? null);
}

/** Overwrites an item saved earlier (editors save to the same item again). Throws "not-found" if it was deleted. */
export async function updateItem(id: string, patch: Pick<SavedItem, "title" | "content">): Promise<void> {
  checkSize(patch.content);
  const existing = await getItem(id);
  if (!existing) throw Object.assign(new Error("That saved item no longer exists."), { code: "not-found" });
  await tx("items", "readwrite", (s) => void s.put({ ...existing, title: patch.title.slice(0, 200), content: patch.content, updatedAt: Date.now() }));
}

export function deleteItem(id: string): Promise<void> {
  return tx<void>("items", "readwrite", (s) => void s.delete(id));
}

export const countItems = () => tx<number>("items", "readonly", (s) => s.count()).catch(() => 0);

// ---------------------------------------------------------------------------
// Backup and restore (.mytoolsbox.json)
// ---------------------------------------------------------------------------

export interface BackupData {
  app?: "mytoolsbox";
  schemaVersion?: number;
  exportedAt?: string;
  favorites?: string[];
  prefs?: Partial<Prefs>;
  history?: HistoryEntry[];
  items?: SavedItem[];
  /** Saved Flows (kept by the Flows module in its own storage). */
  flows?: unknown[];
}

export async function exportBackup(flows: unknown[] = []): Promise<Blob> {
  const [favorites, prefs, history, items] = await Promise.all([kvGet<string[]>("favorites"), kvGet<Prefs>("prefs"), all<HistoryEntry>("history"), all<SavedItem>("items")]);
  const data: BackupData = { app: "mytoolsbox", schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), favorites: favorites ?? [], prefs: prefs ?? DEFAULT_PREFS, history, items, flows };
  await kvSet("lastBackupAt", Date.now());
  return new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
}

/** Merges a backup (or migrated data) into this browser. Existing items with the same id are kept if newer. */
export async function importData(data: BackupData): Promise<{ favorites: number; history: number; items: number }> {
  const result = { favorites: 0, history: 0, items: 0 };
  if (data.favorites?.length) {
    const current = (await kvGet<string[]>("favorites")) ?? [];
    const merged = [...new Set([...current, ...data.favorites.filter((f) => typeof f === "string")])].slice(0, MAX_FAVORITES);
    result.favorites = merged.length - current.length;
    await kvSet("favorites", merged);
    useWorkspace.setState({ favorites: merged });
  }
  if (data.prefs && typeof data.prefs === "object") {
    const prefs = { ...DEFAULT_PREFS, ...(await kvGet<Partial<Prefs>>("prefs")), ...data.prefs };
    await kvSet("prefs", prefs);
    useWorkspace.setState({ prefs });
  }
  if (data.history?.length) {
    const valid = data.history.filter((h) => h && typeof h.toolId === "string" && Number.isFinite(h.at)).slice(0, MAX_HISTORY);
    await tx("history", "readwrite", (s) => void valid.forEach((h) => s.put({ id: h.id || uid(), toolId: h.toolId, at: h.at })));
    result.history = valid.length;
  }
  if (data.items?.length) {
    const existing = new Map((await all<SavedItem>("items")).map((i) => [i.id, i]));
    const valid = data.items.filter((i) => i && typeof i.content === "string" && typeof i.title === "string" && new Blob([i.content]).size <= MAX_ITEM_BYTES);
    const toWrite = valid.filter((i) => !existing.has(i.id) || (existing.get(i.id)!.updatedAt ?? 0) < (i.updatedAt ?? 0));
    await tx("items", "readwrite", (s) =>
      void toWrite.forEach((i) =>
        s.put({ id: i.id || uid(), kind: i.kind ?? "text", title: i.title.slice(0, 200), toolId: i.toolId ?? "", content: i.content, createdAt: i.createdAt ?? Date.now(), updatedAt: i.updatedAt ?? Date.now() }),
      ),
    );
    result.items = toWrite.length;
  }
  if (result.items) void persist();
  return result;
}

export async function readBackupFile(file: File): Promise<BackupData> {
  let data: BackupData;
  try {
    data = JSON.parse(await file.text());
  } catch {
    throw new Error("That file isn't a MyToolsBox backup.");
  }
  if (!data || typeof data !== "object" || (data.app && data.app !== "mytoolsbox")) throw new Error("That file isn't a MyToolsBox backup.");
  return data;
}

export const lastBackupAt = () => kvGet<number>("lastBackupAt").catch(() => undefined);

/** Deletes everything in "Your stuff" on this device (not the Tray). */
export async function clearEverything(): Promise<void> {
  await Promise.all([tx("history", "readwrite", (s) => void s.clear()), tx("items", "readwrite", (s) => void s.clear()), kvSet("favorites", []), kvSet("prefs", DEFAULT_PREFS)]);
  useWorkspace.setState({ favorites: [], prefs: DEFAULT_PREFS });
}
