"use client";

/**
 * Lightweight browser IndexedDB store for non-sensitive Logic workspace UX resilience:
 * auto-saves unsent prompt drafts across reloads and network drops, with a safe
 * localStorage fallback when IndexedDB is unavailable (e.g. private browsing).
 * Never stores secrets, tokens, or PII.
 */

const DB_NAME = "lit-logic-ux";
const DB_VERSION = 1;
const STORE_NAME = "drafts";
const FALLBACK_PREFIX = "logic:draft:";

function openDraftDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "key" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function readDraft(key: string): Promise<string> {
  const safeKey = key || "new";
  const db = await openDraftDb();
  if (db) {
    try {
      const val = await new Promise<string | null>((resolve) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const req = tx.objectStore(STORE_NAME).get(safeKey);
        req.onsuccess = () => resolve(typeof req.result?.text === "string" ? req.result.text : null);
        req.onerror = () => resolve(null);
      });
      if (val !== null) return val;
    } catch {
      /* fallback below */
    }
  }
  try {
    return localStorage.getItem(`${FALLBACK_PREFIX}${safeKey}`) ?? localStorage.getItem("logic:draft") ?? "";
  } catch {
    return "";
  }
}

export async function writeDraft(key: string, text: string): Promise<void> {
  const safeKey = key || "new";
  try {
    if (text) localStorage.setItem(`${FALLBACK_PREFIX}${safeKey}`, text);
    else localStorage.removeItem(`${FALLBACK_PREFIX}${safeKey}`);
    if (safeKey === "new") {
      if (text) localStorage.setItem("logic:draft", text);
      else localStorage.removeItem("logic:draft");
    }
  } catch {
    /* ignore */
  }
  const db = await openDraftDb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      if (text) store.put({ key: safeKey, text, updatedAt: Date.now() });
      else store.delete(safeKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    /* ignore */
  }
}
