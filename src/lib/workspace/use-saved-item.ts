"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { toast } from "sonner";
import { BACKUP_REMINDER_AT, countItems, getItem, saveItem, updateItem, type SavedItem } from "./store";

/**
 * Editor ↔ "Your stuff" bridge: opens `?item=<id>` from this browser and saves back to the same item.
 * Everything stays on this device.
 */
export function useSavedItem(kind: SavedItem["kind"], toolId: string, onOpen: (content: string, title: string) => void) {
  const [itemId, setItemId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const opened = useRef(false);
  const open = useEffectEvent(onOpen);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("item");
    if (!id || opened.current) return;
    opened.current = true;
    getItem(id)
      .then((item) => {
        if (!item || item.kind !== kind) return toast.error("That saved item isn't in this browser.");
        setItemId(item.id);
        open(item.content, item.title);
      })
      .catch(() => toast.error("Couldn't open the saved item."));
  }, [kind]);

  /**
   * Saves to "Your stuff". By default it updates the item opened or saved earlier in this session;
   * `asNew` always creates a new item (calculator results, a different document).
   */
  const save = useCallback(
    async (title: string, content: string, opts: { asNew?: boolean } = {}) => {
      setSaving(true);
      try {
        let updated = false;
        if (itemId && !opts.asNew) {
          try {
            await updateItem(itemId, { title, content });
            updated = true;
          } catch (e) {
            // Deleted meanwhile: save it as a new item instead.
            if ((e as { code?: string }).code !== "not-found") throw e;
          }
        }
        if (!updated) setItemId(await saveItem({ kind, title, toolId, content }));
        const count = await countItems();
        toast.success("Saved to Your stuff", {
          description: count === BACKUP_REMINDER_AT ? "You have 20 saved items. Export a backup in Your stuff to keep them safe." : "Kept in this browser on this device.",
          action: { label: "View", onClick: () => (window.location.href = "/me?tab=saved") },
        });
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Couldn't save.");
      } finally {
        setSaving(false);
      }
    },
    [itemId, kind, toolId],
  );

  /** Forget the opened item, so the next save creates a new one (new design, opened file, template). */
  const reset = useCallback(() => setItemId(null), []);

  return { save, reset, saving };
}
