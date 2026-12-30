import type { Role } from "./session";

/* types/account.ts Session plus id and role; empty fields are left out like the UI's optional fields */
export interface PublicUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  business?: string;
  address?: string;
  smsUpdates: boolean;
  /* profile photo: one of our Blob urls, or a Google picture url */
  image?: string;
  role: Role;
}

/* A row in the owner's staff list */
export interface StaffAccount {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: "staff" | "owner";
  disabled: boolean;
  /* false until an invited person has set a password */
  passwordSet: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}
