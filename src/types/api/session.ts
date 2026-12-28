export type Role = "customer" | "staff" | "owner";

/* The signed-in user for a request (getViewer() in app/api/_lib/session.ts) */
export interface Viewer {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  sessionId: string;
}
