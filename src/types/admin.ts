import type { ReactNode } from "react";
import type { ArtKind } from "./art";
import type { OptionChoice, OptionDisplay, QuantityTier } from "./product";
import type { PhotoFit } from "./site";

/* ---------- Staff session and shell ---------- */

export interface AdminSession {
  name: string;
  email: string;
  role: "Owner" | "Staff";
}

export type AdminIcon = "dashboard" | "orders" | "products" | "categories" | "variations" | "promotions" | "home" | "training" | "settings";

export interface AdminNavLink {
  label: string;
  href: string;
  icon: AdminIcon;
}

export interface AdminShellProps {
  links: AdminNavLink[];
  children: ReactNode;
}

/* Whether list pages show the sample records or start empty, so both states can be reviewed */
export type AdminPreview = "sample" | "empty";

export interface AdminPageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  /* link back to a parent list */
  back?: { href: string; label: string };
}

/* ---------- Orders ---------- */

/* Agreed order statuses, in the order a job moves through the studio */
export type AdminOrderStatus = "new" | "proof" | "printing" | "ready" | "completed" | "cancelled";

export type PaymentStatus = "paid" | "pending" | "failed" | "refunded";

export interface AdminOrderLine {
  product: string;
  productId: string;
  art: ArtKind;
  color?: string;
  quantity: number;
  unitLabel: string;
  options: { label: string; value: string }[];
  unitPrice: number;
}

export interface AdminOrderEvent {
  status: AdminOrderStatus;
  /* ISO date-time */
  at: string;
  by: string;
  note?: string;
}

export interface AdminOrder {
  id: string;
  /* ISO date-time */
  placed: string;
  customer: { name: string; email: string; phone: string };
  lines: AdminOrderLine[];
  delivery: number;
  fulfilment: "pickup" | "delivery";
  address?: string;
  payment: { status: PaymentStatus; method: "Mobile money" | "Card"; reference?: string };
  status: AdminOrderStatus;
  history: AdminOrderEvent[];
  /* note the customer left at checkout */
  customerNote?: string;
}

export interface AdminOrdersViewProps {
  orders: AdminOrder[];
}

export interface AdminOrderDetailProps {
  order: AdminOrder;
}

export interface StatusBadgeProps {
  status: AdminOrderStatus;
}

export interface PaymentBadgeProps {
  status: PaymentStatus;
}

export type AdminOrderPageParams = PageProps<"/admin/orders/[id]">["params"];

export interface AdminOrderContentProps {
  params: AdminOrderPageParams;
}

/* ---------- Products ---------- */

export type PublishState = "published" | "draft";

export interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  categorySlug: string;
  categoryName: string;
  groupName: string;
  art: ArtKind;
  color?: string;
  description: string;
  price: number;
  unitLabel: string;
  tiers: QuantityTier[];
  /* ids of the variation sets this product uses */
  variationIds: string[];
  status: PublishState;
  /* ISO date */
  updated: string;
}

export interface AdminProductsViewProps {
  products: AdminProduct[];
  categories: AdminCategoryOption[];
}

export interface ProductEditorProps {
  /* undefined when adding a new product */
  product?: AdminProduct;
  categories: AdminCategoryOption[];
  variations: VariationSet[];
}

export type AdminProductPageParams = PageProps<"/admin/products/[id]">["params"];

export interface AdminProductContentProps {
  params: AdminProductPageParams;
}

/* ---------- Categories ---------- */

export interface AdminCategoryGroup {
  slug: string;
  name: string;
  productCount: number;
}

export interface AdminCategory {
  slug: string;
  name: string;
  intro: string;
  art: ArtKind;
  color?: string;
  tone: string;
  visible: boolean;
  groups: AdminCategoryGroup[];
  /* uploaded category picture, fitted to the category tile size; the drawing is shown when empty */
  image?: string;
}

/* category plus its groups, for the product editor's selects */
export interface AdminCategoryOption {
  slug: string;
  name: string;
  groups: string[];
}

export interface AdminCategoriesViewProps {
  categories: AdminCategory[];
}

export interface CategoryRowProps {
  category: AdminCategory;
  index: number;
  total: number;
  others: Pick<AdminCategory, "slug" | "name">[];
  onMove: (from: number, to: number) => void;
  onChange: (category: AdminCategory) => void;
  onRemove: (slug: string) => void;
}

/* The one form for adding and editing a category, sections included */
export interface CategoryFormProps {
  /* the category being edited; leave out to add a new one */
  category?: AdminCategory;
  /* the other categories, so two can't share a name or web address */
  others: Pick<AdminCategory, "slug" | "name">[];
  onSave: (category: AdminCategory) => void;
  onCancel: () => void;
}

/* A section row while the form is open; key stays put while the name is typed */
export interface SectionDraft {
  key: string;
  slug: string;
  name: string;
  productCount: number;
}

/* ---------- Variations ---------- */

/* A reusable option such as "Paper" or "Colour" with its choices */
export interface VariationSet {
  id: string;
  name: string;
  display: OptionDisplay;
  choices: OptionChoice[];
  /* how many products use it */
  productCount: number;
  categories: string[];
}

export interface AdminVariationsViewProps {
  variations: VariationSet[];
}

export interface VariationCardProps {
  variation: VariationSet;
  onChange: (variation: VariationSet) => void;
  onRemove: (id: string) => void;
}

/* ---------- Dashboard ---------- */

export interface AdminDashboardProps {
  orders: AdminOrder[];
  productCount: number;
  draftCount: number;
  categoryCount: number;
}

export interface AdminSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}

/* ---------- Pictures ---------- */

export interface ImagePickerProps {
  value?: string;
  onChange: (value: string | undefined) => void;
  /* size the picture is fitted to */
  width: number;
  height: number;
  label: string;
  /* first half of the line under the buttons; "fitted to W × H automatically" is added */
  hint?: string;
  defaultFit?: PhotoFit;
  /* shown in the frame before a picture is chosen */
  placeholder?: ReactNode;
}

/* ---------- Storefront content editors ---------- */

export interface SaveBarProps {
  /* unsaved edits exist */
  dirty: boolean;
  message: string | null;
  onDiscard: () => void;
  /* go back to the content the site launched with */
  onReset?: () => void;
}

export interface EditorProps<T> {
  initial: T;
}
