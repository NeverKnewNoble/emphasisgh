"use client";

import { useSyncExternalStore } from "react";
import { getSessionServerSnapshot, getSessionSnapshot, subscribeSession } from "@/utils/session";

/* The signed-in person; false when signed out, null while still unknown (server render) */
export function useSession() {
  return useSyncExternalStore(subscribeSession, getSessionSnapshot, getSessionServerSnapshot);
}
