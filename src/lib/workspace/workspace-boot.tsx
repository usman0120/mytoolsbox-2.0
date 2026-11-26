"use client";

import { useEffect } from "react";
import { useWorkspace } from "./store";

const TRANSITION_DONE = "mtb.firebaseTransition.done";

/** True if this browser still holds a Firebase sign-in from before MyToolsBox went account-free. */
async function hasFirebaseSession(): Promise<boolean> {
  try {
    if (localStorage.getItem(TRANSITION_DONE)) return false;
    if (Object.keys(localStorage).some((k) => k.startsWith("firebase:authUser"))) return true;
    const dbs = (await indexedDB.databases?.()) ?? [];
    return dbs.some((d) => d.name === "firebaseLocalStorageDb");
  } catch {
    return false;
  }
}

/**
 * Loads "Your stuff" from this browser on every page. For one transition release it also copies a
 * signed-in visitor's account data into the browser and signs them out; Firebase code loads only then.
 */
export function WorkspaceBoot() {
  const load = useWorkspace((s) => s.load);

  useEffect(() => {
    void (async () => {
      await load();
      if (await hasFirebaseSession()) {
        const { runFirebaseTransition } = await import("./firebase-transition");
        await runFirebaseTransition();
        localStorage.setItem(TRANSITION_DONE, String(Date.now()));
      }
    })().catch(() => {});
  }, [load]);

  return null;
}
