"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Expense, Pod } from "./data";

type DriverChange = { action: "expense"; id: string; expense: Omit<Expense, "id" | "at" | "synced" | "check"> }
  | { action: "deliver"; id: string; pod: Omit<Pod, "at" | "synced"> };

type PendingChange = {
  position: number;
  owner: string;
  operation: string;
  recordedAt: number;
  change: DriverChange;
  error?: string;
};

let opening: Promise<IDBDatabase> | undefined;
const storeName = "pending";

function outbox() {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("zimfleet-driver-outbox", 1);
    request.onupgradeneeded = () => {
      const pending = request.result.createObjectStore(storeName, { keyPath: "position", autoIncrement: true });
      pending.createIndex("owner", "owner");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Another tab is blocking offline storage."));
  }).catch((error) => {
    opening = undefined;
    throw error;
  });
  return opening;
}

async function transact<T>(mode: IDBTransactionMode, run: (pending: IDBObjectStore) => IDBRequest<T>) {
  const db = await outbox();
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(storeName, mode);
    const request = run(transaction.objectStore(storeName));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error ?? request.error);
    transaction.onerror = () => reject(transaction.error ?? request.error);
  });
}

const list = (owner: string) => transact("readonly", (store) => store.index("owner").getAll(owner)) as Promise<PendingChange[]>;
const remove = (position: number) => transact("readwrite", (store) => store.delete(position));

export function useDriverOutbox(owner: string | undefined, online: boolean, refresh: () => Promise<void>) {
  const [pending, setPending] = useState<PendingChange[]>([]);
  const [storageError, setStorageError] = useState("");
  const uploading = useRef(false);
  const scope = useRef<string | undefined>(undefined);
  scope.current = owner;

  const load = useCallback(async () => {
    if (!owner) return;
    const latest = await list(owner);
    if (scope.current === owner) setPending(latest);
  }, [owner]);

  const flush = useCallback(async () => {
    if (!owner || !online || !navigator.onLine || uploading.current) return;
    uploading.current = true;
    let changed = false;
    try {
      for (const item of await list(owner)) {
        if (scope.current !== owner || item.error) break;
        const response = await fetch("/api/trips", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...item.change, operation: item.operation, queuedBy: owner, recordedAt: item.recordedAt }),
          signal: AbortSignal.timeout(8000),
        });
        if (response.ok) {
          await remove(item.position);
          changed = true;
          continue;
        }
        if (response.status === 401) {
          changed = true;
          break;
        }
        // Keep the queue in order when a trip change needs the driver's attention.
        if (response.status < 500 && response.status !== 429) {
          const result = await response.json().catch(() => ({}));
          await transact("readwrite", (store) => store.put({ ...item, error: result.error ?? "The server rejected this entry." }));
        }
        break;
      }
    } catch {
      // Entries stay on this device for the next reconnect or retry.
    } finally {
      if (changed && scope.current === owner) await refresh();
      await load().catch(() => {});
      uploading.current = false;
    }
  }, [load, online, owner, refresh]);

  useEffect(() => {
    if (!owner) return;
    void load().catch(() => setStorageError("Offline storage is unavailable in this browser."));
    void flush();
    const timer = window.setInterval(flush, 5000);
    window.addEventListener("online", flush);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("online", flush);
    };
  }, [flush, load, owner]);

  async function enqueue(change: DriverChange) {
    if (!owner) return false;
    try {
      const operation = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
      await queueChange({ change, owner, operation, recordedAt: Date.now() });
      setStorageError("");
      await load().catch(() => {});
      void flush();
      return true;
    } catch (error) {
      setStorageError(error instanceof Error && error.message === "Delivery is already queued."
        ? error.message
        : "Could not save on this device. Keep this form open and free some browser storage before trying again.");
      return false;
    }
  }

  async function resolveBlocked(item: PendingChange, discard: boolean) {
    if (item.owner !== owner) return;
    try {
      if (discard) await remove(item.position);
      else await transact("readwrite", (store) => store.put({ ...item, error: undefined }));
      await load();
      void flush();
    } catch {
      setStorageError("Could not update the saved entry on this device.");
    }
  }

  return { pending: pending.filter((entry) => entry.owner === owner), storageError: owner ? storageError : "", enqueue, resolveBlocked };
}

async function queueChange(item: Omit<PendingChange, "position">) {
  const db = await outbox();
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    const store = transaction.objectStore(storeName);
    const get = store.index("owner").getAll(item.owner);
    let duplicate = false;
    get.onsuccess = () => {
      duplicate = (get.result as PendingChange[]).some((pending) =>
        pending.change.id === item.change.id && pending.change.action === "deliver",
      );
      if (duplicate) transaction.abort();
      else store.add(item);
    };
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(duplicate ? new Error("Delivery is already queued.") : transaction.error);
  });
}
