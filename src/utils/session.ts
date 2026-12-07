import type { Session } from "@/types/account";
import { createLocalStore } from "./localStore";

/* Front-end stand-in for sign-in so the signed-in screens can be built and reviewed.
   TODO: replace with the accounts backend; nothing here checks a password. */
const store = createLocalStore<Session | false>("emfarsis-session", false);

export const subscribeSession = store.subscribe;
export const getSessionSnapshot = store.get;
export const getSessionServerSnapshot = store.getServer;

export const signIn = (session: Session) => store.set(session);
export const signOut = () => store.set(false);

/* Saves profile changes for the signed-in person */
export function updateSession(changes: Partial<Session>) {
  const current = store.get();
  if (current) store.set({ ...current, ...changes });
}

/* "kofi.mensah@…" → "Kofi Mensah" when no name was given */
export function nameFromEmail(email: string) {
  const local = email.split("@")[0] ?? email;
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
