"use client";
// Tiny IndexedDB wrapper: swings live on this device only.
import type { Profile, SwingRecord } from "./types";
import { rescore } from "./scoring";

const DB = "puttr", STORE = "swings";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const saveSwing = (s: SwingRecord) => tx("readwrite", (st) => st.put(s));
export const getSwing = async (id: string) => rescore(await tx<SwingRecord | undefined>("readonly", (st) => st.get(id)));
export const deleteSwing = (id: string) => tx("readwrite", (st) => st.delete(id));
export async function listSwings(): Promise<SwingRecord[]> {
  const all = await tx<SwingRecord[]>("readonly", (st) => st.getAll());
  return all.map(rescore).sort((a, b) => b.createdAt - a.createdAt);
}

const PROFILE_KEY = "puttr-profile";
export function loadProfile(): Profile {
  try {
    const p = JSON.parse(localStorage.getItem(PROFILE_KEY) || "null");
    if (p && (p.hand === "right" || p.hand === "left") && p.heightCm > 100) return p;
  } catch {}
  return { hand: "right", heightCm: 175 };
}
export function saveProfile(p: Profile) {
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); } catch {}
}

export async function requestPersistence() {
  try { await navigator.storage?.persist?.(); } catch {}
}
