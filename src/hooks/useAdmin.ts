"use client";

import { useSyncExternalStore } from "react";
import {
  getAdminPreviewServerSnapshot,
  getAdminPreviewSnapshot,
  getAdminSessionServerSnapshot,
  getAdminSessionSnapshot,
  subscribeAdminPreview,
  subscribeAdminSession,
} from "@/utils/adminSession";

/* Signed-in staff member; false when signed out, null while unknown (server render) */
export function useAdminSession() {
  return useSyncExternalStore(subscribeAdminSession, getAdminSessionSnapshot, getAdminSessionServerSnapshot);
}

/* "sample" or "empty"; null while unknown */
export function useAdminPreview() {
  return useSyncExternalStore(subscribeAdminPreview, getAdminPreviewSnapshot, getAdminPreviewServerSnapshot);
}
