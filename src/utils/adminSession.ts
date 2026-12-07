import type { AdminPreview, AdminSession } from "@/types/admin";
import { createLocalStore } from "./localStore";

/* Front-end stand-in for staff sign-in so the admin screens can be built and reviewed.
   TODO: replace with real staff accounts and server-side checks on every admin route. */
const session = createLocalStore<AdminSession | false>("emfarsis-admin-session", false);

export const subscribeAdminSession = session.subscribe;
export const getAdminSessionSnapshot = session.get;
export const getAdminSessionServerSnapshot = session.getServer;
export const adminSignIn = (s: AdminSession) => session.set(s);
export const adminSignOut = () => session.set(false);

/* Review switch: show the sample records or the empty states. Remove once real data is connected. */
const preview = createLocalStore<AdminPreview>("emfarsis-admin-preview", "sample");

export const subscribeAdminPreview = preview.subscribe;
export const getAdminPreviewSnapshot = preview.get;
export const getAdminPreviewServerSnapshot = preview.getServer;
export const setAdminPreview = (p: AdminPreview) => preview.set(p);
