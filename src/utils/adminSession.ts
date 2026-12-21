import type { AdminSession } from "@/types/admin";
import { createLocalStore } from "./localStore";

/* Front-end stand-in for staff sign-in so the admin screens can be built and reviewed.
   TODO: replace with real staff accounts and server-side checks on every admin route. */
const session = createLocalStore<AdminSession | false>("emfarsis-admin-session", false);

export const subscribeAdminSession = session.subscribe;
export const getAdminSessionSnapshot = session.get;
export const getAdminSessionServerSnapshot = session.getServer;
export const adminSignIn = (s: AdminSession) => session.set(s);
export const adminSignOut = () => session.set(false);
