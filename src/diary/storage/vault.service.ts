import { Capacitor, registerPlugin } from "@capacitor/core";

const android = Capacitor.getPlatform() === "android";

const vault = registerPlugin<{
  read(): Promise<{ data?: string }>;
  write(options: { data: string }): Promise<void>;
  clear(): Promise<void>;
}>("DiaryVault");

const name = "potok.diary.v1";

// Keep the browser key non-exportable. Only ciphertext lives in the tab.
async function browserKey(): Promise<CryptoKey> {
  const candidate = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, [
    "encrypt",
    "decrypt",
  ]);
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onblocked = () => reject(new Error("Storage unavailable"));
    request.onupgradeneeded = () => request.result.createObjectStore("keys");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("keys", "readwrite");
      const store = tx.objectStore("keys");
      const lookup = store.get("cache");
      lookup.onsuccess = () => {
        if (!lookup.result) store.put(candidate, "cache");
      };
      tx.oncomplete = () => {
        db.close();
        resolve(lookup.result ?? candidate);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}

let key: Promise<CryptoKey> | undefined;

function getKey() {
  return (key ??= browserKey().catch((e) => {
    key = undefined;
    throw e;
  }));
}

export async function seal(data: string, key: CryptoKey) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(data),
  );
  const buffer = new Uint8Array(encrypted.byteLength + 12);
  buffer.set(iv);
  buffer.set(new Uint8Array(encrypted), 12);
  let binary = "";
  for (let i = 0; i < buffer.length; i += 8192)
    binary += String.fromCharCode(...buffer.subarray(i, i + 8192));
  return btoa(binary);
}

export async function unseal(data: string, key: CryptoKey) {
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: bytes.slice(0, 12) },
    key,
    bytes.slice(12),
  );
  return new TextDecoder().decode(plain);
}

export async function readVault() {
  if (android) return (await vault.read()).data;
  const data = sessionStorage.getItem(name);
  return data ? unseal(data, await getKey()) : undefined;
}

// Serialize writes and logout so an older snapshot cannot restore a signed-out user.
let tail = Promise.resolve();

export function writeVault(data?: string) {
  const task = tail.then(async () => {
    if (typeof window === "undefined") return;
    if (android) return data ? vault.write({ data }) : vault.clear();
    if (data) sessionStorage.setItem(name, await seal(data, await getKey()));
    else sessionStorage.removeItem(name);
  });
  tail = task.catch(() => {});
  return task;
}
