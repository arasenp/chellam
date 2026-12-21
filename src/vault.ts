import type { State } from "./model";
import type { Session } from "@supabase/supabase-js";
type Bundle = { state: State; session: Session };
type Saved = {
  id: ArrayBuffer;
  salt: Uint8Array<ArrayBuffer>;
  iv: Uint8Array<ArrayBuffer>;
  cipher: ArrayBuffer;
};
const db = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("chellam-private-v1", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("vault");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
async function record(value?: Saved | null) {
  const database = await db();
  return new Promise<Saved | undefined>((resolve, reject) => {
    const tx = database.transaction("vault", "readwrite"),
      s = tx.objectStore("vault");
    const req =
      value === null
        ? s.delete("only")
        : value
          ? s.put(value, "only")
          : s.get("only");
    tx.oncomplete = () => {
      database.close();
      resolve(req.result as Saved | undefined);
    };
    tx.onabort = () => reject(tx.error);
  });
}
const random = (n = 32) => crypto.getRandomValues(new Uint8Array(n));
let unlocked:
  | { id: ArrayBuffer; salt: Uint8Array<ArrayBuffer>; key: CryptoKey }
  | undefined;
export const active = () => !!unlocked;
export const exists = async () => !!(await record());
async function secret(id: ArrayBuffer, salt: Uint8Array<ArrayBuffer>) {
  const credential = (await navigator.credentials.get({
    publicKey: {
      challenge: random(),
      allowCredentials: [{ id, type: "public-key" }],
      userVerification: "required",
      extensions: {
        prf: { eval: { first: salt } },
      } as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential;
  const result = (credential.getClientExtensionResults() as any).prf?.results
    ?.first;
  if (!result) throw Error("Passkey encryption unavailable on this device.");
  return crypto.subtle.importKey("raw", result, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}
export async function enable() {
  const cred = (await navigator.credentials.create({
    publicKey: {
      rp: { name: "Chellam" },
      user: {
        id: random(),
        name: "Chellam private journal",
        displayName: "Chellam",
      },
      challenge: random(),
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        userVerification: "required",
        residentKey: "required",
      },
      extensions: { prf: {} } as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential;
  if (!(cred.getClientExtensionResults() as any).prf?.enabled)
    throw Error("Passkey encryption unavailable.");
  const id = cred.rawId,
    salt = random();
  unlocked = { id, salt, key: await secret(id, salt) };
}
export async function unlock(): Promise<Bundle> {
  const saved = await record();
  if (!saved) throw Error();
  const { id, salt, iv, cipher } = saved,
    key = await secret(id, salt);
  const raw = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipher);
  unlocked = { id, salt, key };
  return JSON.parse(new TextDecoder().decode(raw));
}
let writes = Promise.resolve();
export function save(value: Bundle) {
  if (!unlocked) return Promise.resolve();
  const { key, id, salt } = unlocked,
    iv = random(12),
    raw = new TextEncoder().encode(JSON.stringify(value));
  writes = writes
    .catch(() => {})
    .then(async () => {
      const cipher = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        key,
        raw,
      );
      await record({ id, salt, iv, cipher });
    });
  return writes;
}
export async function forget() {
  unlocked = undefined;
  await writes.catch(() => {});
  await record(null);
}
