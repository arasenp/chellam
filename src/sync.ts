import { createClient, type Session } from "@supabase/supabase-js";
import {
  empty,
  apply,
  example,
  type Change,
  type Data,
  type State,
} from "./model";
import * as vault from "./vault";
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const db =
  !__DEMO__ && url && key
    ? createClient(url, key, {
        auth: { persistSession: false, detectSessionInUrl: false },
      })
    : null;
let auth: Session | null = null,
  state: State | null = __DEMO__ ? empty(example()) : null;
let syncing = false,
  offline = !navigator.onLine,
  locked = false,
  issue = "",
  conflict = false;
let listener = () => {};
export const observe = (fn: () => void) => {
  listener = fn;
};
export const snapshot = () => ({
  state,
  issue,
  offline,
  locked,
  conflict,
  protected: vault.active(),
  configured: !!db,
});
function persist() {
  listener();
  if (auth && state && vault.active())
    vault.save({ session: auth, state }).catch(() => {
      issue = "Device storage failed. Keep Chellam open until synced.";
      listener();
    });
}
db?.auth.onAuthStateChange((event, s) => {
  if (event === "TOKEN_REFRESHED" && s && auth?.user.id === s.user.id) {
    auth = s;
    persist();
  }
  if (event === "SIGNED_OUT" && auth) {
    auth = null;
    state = null;
    locked = vault.active();
    listener();
  }
});
export async function init() {
  if (__DEMO__) return;
  locked = await vault.exists().catch(() => false);
  listener();
  addEventListener("online", () => {
    offline = false;
    void sync();
  });
  addEventListener("offline", () => {
    offline = true;
    listener();
  });
  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    await navigator.serviceWorker.register("./sw.js").catch(() => {
      issue = "Offline installation unavailable.";
      listener();
    });
  }
}
export async function requestCode(email: string) {
  if (!db) throw Error("Connect Supabase first.");
  const { error } = await db.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false },
  });
  if (error)
    throw Error(
      "Unable to send a code. Check the invitation and try again later.",
    );
}
export async function verify(email: string, token: string) {
  if (!db) throw Error();
  const { data, error } = await db.auth.verifyOtp({
    email,
    token,
    type: "email",
  });
  if (error || !data.session)
    throw Error("Check your code or request another one.");
  const result = await db.rpc("chellam_app");
  if (result.error) {
    await db.auth.signOut({ scope: "local" });
    throw Error("This account is not paired. Check both invitations.");
  }
  auth = data.session;
  state = empty(result.data as Data);
  issue = "";
  persist();
}
export async function protect() {
  await vault.enable();
  try {
    await vault.save({ state: state!, session: auth! });
  } catch {
    await vault.forget();
    throw Error();
  }
  listener();
}
export async function unlock() {
  const value = await vault.unlock();
  state = value.state;
  auth = value.session;
  locked = false;
  issue = "";
  listener();
  void sync();
}
export async function lock() {
  if (!auth || !state || !vault.active()) return;
  const snapshot = { session: auth, state };
  locked = true;
  state = null;
  auth = null;
  listener();
  try {
    await vault.save(snapshot);
    location.reload();
  } catch {
    state = snapshot.state;
    auth = snapshot.session;
    locked = false;
    issue =
      "Could not save the encrypted copy. Keep Chellam open until synced.";
    listener();
  }
}
export async function logout() {
  if (state?.queue.length && !confirm("This removes unsent changes. Continue?"))
    return;
  if (!confirm("Remove local letters, drafts and sign-in from this phone?"))
    return;
  await vault.forget();
  state = null;
  auth = null;
  locked = false;
  issue = "";
  listener();
  if ("serviceWorker" in navigator)
    try {
      await (
        await (
          await navigator.serviceWorker.getRegistration()
        )?.pushManager.getSubscription()
      )?.unsubscribe();
    } catch {}
  await db?.auth.signOut({ scope: "local" }).catch(() => {});
  location.reload();
}
export function draft(date: string, body: string) {
  if (!state) return;
  state = { ...state, drafts: { ...state.drafts, [date]: body } };
  persist();
}
export function change(c: Change) {
  if (!state) return;
  state = {
    ...state,
    data: apply(state.data, c),
    queue: __DEMO__ ? [] : [...state.queue, c],
  };
  if (c.action === "send") delete state.drafts[c.d!];
  persist();
  void sync();
}
let exampleSettings = { hidden: [] as number[], water: 10, reminder: "07:30" },
  sampleDrafts: Record<string, string> = {};
export function swap() {
  if (!__DEMO__ || !state) return;
  const { me, other, hidden, water, reminder } = state.data;
  const drafts = state.drafts;
  state = {
    ...state,
    drafts: sampleDrafts,
    data: {
      ...state.data,
      ...exampleSettings,
      me: other,
      other: me,
      visible: Array.from({ length: 10 }, (_, i) => i).filter(
        (i) => !hidden.includes(i),
      ),
    },
  };
  sampleDrafts = drafts;
  exampleSettings = { hidden, water, reminder };
  listener();
}
export async function resolve() {
  if (
    !state ||
    !confirm(
      "Discard the first conflicting change and reload that record from the server?",
    )
  )
    return;
  state = { ...state, queue: state.queue.slice(1) };
  conflict = false;
  persist();
  void sync();
}
export async function sync() {
  if (
    __DEMO__ ||
    !state ||
    !auth ||
    !db ||
    syncing ||
    conflict ||
    !navigator.onLine
  )
    return;
  syncing = true;
  try {
    if (!(await db.auth.getSession()).data.session) {
      const result = await db.auth.setSession(auth);
      if (result.error || !result.data.session)
        throw Error("Please reconnect or sign in again.");
      auth = result.data.session;
    }
    while (state && auth) {
      const c: Change | undefined = state.queue[0];
      const { data, error }: { data: unknown; error: { code: string } | null } =
        await db.rpc("chellam_app", { c: c || {} });
      if (!state || !auth) break;
      if (error) {
        conflict = !!c && error.code === "P0001";
        throw Error(
          conflict
            ? "An entry changed on another device. Review before discarding your change."
            : "Unable to sync. Check your connection or sign in again.",
        );
      }
      if (
        !c &&
        !state.queue.length &&
        !issue &&
        JSON.stringify(state.data) === JSON.stringify(data)
      )
        break;
      if ((data as Data).me.id !== auth.user.id)
        throw Error("Account mismatch.");
      const queue: Change[] = state.queue.slice(c ? 1 : 0);
      state = { ...state, data: queue.reduce(apply, data as Data), queue };
      issue = "";
      offline = false;
      persist();
      if (!queue.length) break;
    }
  } catch (e) {
    issue = e instanceof Error ? e.message : "Unable to sync.";
  } finally {
    syncing = false;
    listener();
  }
}
export async function pushStatus() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window))
    return false;
  return !!(await (
    await navigator.serviceWorker.getRegistration()
  )?.pushManager.getSubscription());
}
export async function notifications(on: boolean) {
  if (
    !db ||
    !("serviceWorker" in navigator) ||
    !("PushManager" in window) ||
    !import.meta.env.VITE_VAPID_PUBLIC_KEY
  )
    throw Error(
      "Install on the iPhone Home Screen and check push configuration.",
    );
  if (on && (await Notification.requestPermission()) !== "granted")
    throw Error("Allow notifications in iPhone Settings.");
  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg) throw Error("Finish installation, then reopen Chellam.");
  const current = await reg.pushManager.getSubscription();
  const sub = on
    ? current ||
      (await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: import.meta.env.VITE_VAPID_PUBLIC_KEY,
      }))
    : current;
  const { error } = await db.rpc("chellam_app", {
    c: on
      ? { action: "subscribe", sub: sub?.toJSON() }
      : { action: "unsubscribe" },
  });
  if (error) {
    if (on && !current) await sub?.unsubscribe();
    throw Error("Unable to save the Apple push subscription.");
  }
  if (!on) await sub?.unsubscribe();
}
