"use client";

// TRANSITION RELEASE ONLY (docs/finalization.md section 4, item 6). Remove this file, the `firebase` package and the
// NEXT_PUBLIC_FIREBASE_* variables one release after going account-free.
//
// Loaded dynamically only when the browser still has a Firebase sign-in. Copies the account's favourites,
// preferences, history and saved items into "Your stuff" on this device once, then signs out.
import { deleteApp, initializeApp } from "firebase/app";
import { getAuth, onAuthStateChanged, signOut, type User } from "firebase/auth";
import { collection, doc, getDoc, getDocs, getFirestore, limit, orderBy, query } from "firebase/firestore";
import { toast } from "sonner";
import { toManifestId } from "./ids";
import { importData, type HistoryEntry, type SavedItem } from "./store";

// Firebase web config identifies the project to the browser SDK; it isn't a secret.
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

function forgetSession() {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `__session=; path=/; max-age=0; SameSite=Lax${secure}`;
  document.cookie = `__uid=; path=/; max-age=0; SameSite=Lax${secure}`;
  Object.keys(localStorage).filter((k) => k.startsWith("firebase:")).forEach((k) => localStorage.removeItem(k));
  try {
    indexedDB.deleteDatabase("firebaseLocalStorageDb");
  } catch {}
}

export async function runFirebaseTransition(): Promise<void> {
  if (!config.apiKey || !config.projectId) return forgetSession();
  const app = initializeApp(config);
  try {
    const auth = getAuth(app);
    const user = await new Promise<User | null>((resolve) => {
      const off = onAuthStateChanged(auth, (u) => {
        off();
        resolve(u);
      });
      setTimeout(() => resolve(null), 10_000);
    });
    if (user && !user.isAnonymous) {
      const db = getFirestore(app);
      const [profile, history, items] = await Promise.all([
        getDoc(doc(db, "users", user.uid)).catch(() => null),
        getDocs(query(collection(db, "users", user.uid, "history"), orderBy("at", "desc"), limit(300))).catch(() => null),
        getDocs(query(collection(db, "users", user.uid, "items"), limit(200))).catch(() => null),
      ]);
      const data = profile?.exists() ? profile.data() : {};
      const result = await importData({
        favorites: Array.isArray(data.favorites) ? data.favorites.map((f: string) => toManifestId(f) ?? f) : [],
        prefs: typeof data.prefs === "object" ? data.prefs : undefined,
        history: (history?.docs ?? []).flatMap((d): HistoryEntry[] => {
          const v = d.data();
          const toolId = toManifestId(String(v.toolId ?? ""));
          return toolId ? [{ id: d.id, toolId, at: Number(v.at) || 0 }] : [];
        }),
        items: (items?.docs ?? []).map((d): SavedItem => ({ id: d.id, ...(d.data() as Omit<SavedItem, "id">) })),
      });
      await signOut(auth).catch(() => {});
      toast.success("Accounts are no longer needed", {
        description: `Your favourites${result.items ? `, history and ${result.items} saved items` : " and history"} are now kept in this browser. Export a backup in Your stuff to move them.`,
        duration: 12_000,
        action: { label: "Your stuff", onClick: () => (window.location.href = "/me") },
      });
    }
  } finally {
    await deleteApp(app).catch(() => {});
    forgetSession();
  }
}
