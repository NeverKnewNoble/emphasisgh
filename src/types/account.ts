import type { ReactNode } from "react";
import type { ArtKind } from "./art";
import type { NavLink } from "./navigation";
import type { CustomerOrder } from "./api/orders";

/* The signed-in person, kept in the browser until real accounts exist */
export interface Session {
  name: string;
  email: string;
  phone?: string;
  business?: string;
  /* delivery area, e.g. "East Legon, Accra" */
  address?: string;
  /* text when an order is ready */
  smsUpdates?: boolean;
  /* profile photo url; the initials show when there is none */
  image?: string;
}

export type AccountLinkIcon = "profile" | "orders" | "cart" | "favourites" | "designs";

export interface AccountLink extends NavLink {
  icon: AccountLinkIcon;
}

export interface AccountMenuProps {
  links: AccountLink[];
}

export interface AccountNavProps {
  links: AccountLink[];
}

/* ---------- Orders ---------- */

/* In the order a print job moves through the studio */
export type OrderStatus = "received" | "proof" | "printing" | "ready" | "completed";

export interface OrderLine {
  name: string;
  /* product page, for "Buy again" */
  href: string;
  art: ArtKind;
  color?: string;
  quantity: number;
  unitLabel: string;
  /* short summary of the chosen options */
  details: string;
  total: number;
}

export interface Order {
  id: string;
  /* ISO date */
  placed: string;
  status: OrderStatus;
  fulfilment: "pickup" | "delivery";
  /* pickup point or delivery area */
  where: string;
  lines: OrderLine[];
  delivery: number;
  /* expected ready / delivery date, ISO */
  due?: string;
}

/* ---------- Saved designs ---------- */

export interface SavedDesign {
  id: string;
  name: string;
  /* the product the design is set up for */
  product: string;
  href: string;
  art: ArtKind;
  color?: string;
  /* ISO date */
  updated: string;
  /* "draft": still being worked on, "approved": proof signed off and ready to print */
  state: "draft" | "approved";
}

/* Sample data that belongs to one sample account, so the filled and empty
   views can both be seen: sign in with this email to see it */
export interface SampleAccount {
  email: string;
  orders: Order[];
  designs: SavedDesign[];
}

export interface OrdersViewProps {
  whatsapp: string;
}

export interface OrderCardProps {
  /* GET /api/account/orders: Order plus cancelled, payment and money totals */
  order: CustomerOrder;
  whatsapp: string;
}

export interface DesignsViewProps {
  whatsapp: string;
}

export interface DesignCardProps {
  design: SavedDesign;
  whatsapp: string;
  onRemove: (id: string) => void;
}

export interface OrderProgressProps {
  status: OrderStatus;
  fulfilment: Order["fulfilment"];
}

export interface ProfileFieldProps {
  label: string;
  htmlFor: string;
  hint?: string;
  /* the server's message for this field (ApiError.fields) */
  error?: string;
  children: ReactNode;
}

export interface ProfileFormProps {
  session: Session;
}

/* the change-password and delete-account forms on the profile page */
export interface ProfileSubFormProps {
  onDone: () => void;
}

export interface AccountIconProps {
  icon: AccountLinkIcon;
}


/* ---------- Profile photo ---------- */

/* A round profile photo, or the person's initials when there is none (or it fails to load) */
export interface AvatarProps {
  name: string;
  image?: string | null;
  /* size, background and text classes, e.g. "size-12 bg-cyan text-[16px]" */
  className: string;
}

/* the avatar with "Upload photo" / "Change photo" and "Remove" at the top of the profile page */
export interface ProfilePhotoProps {
  session: Session;
}

/* the window that lines a chosen photo up in the circle before it is uploaded */
export interface PhotoCropDialogProps {
  file: File;
  /* the chosen square, ready to upload */
  onDone: (photo: File) => void;
  onCancel: () => void;
}
