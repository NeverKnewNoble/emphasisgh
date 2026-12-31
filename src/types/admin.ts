import type { FormEvent, ReactNode } from "react";
import type { ArtKind } from "./art";
import type { HeroImageSlide, HeroSlide, HeroSlideAlign, HeroSlideColorKey, SocialLink } from "./home";
import type { CustomSize, OptionChoice, OptionDisplay, QuantityTier, SizeUnit } from "./product";
import type { ContactSettings, PhotoFit, PromoDeal, PromoPage, ReadyItem, ReadySize, TrainingSession } from "./site";

/* ---------- Staff session and shell ---------- */

export interface AdminSession {
  name: string;
  email: string;
  role: "Owner" | "Staff";
}

export type AdminIcon = "dashboard" | "orders" | "products" | "categories" | "variations" | "promotions" | "home" | "training" | "settings" | "store";

export interface AdminNavLink {
  label: string;
  href: string;
  icon: AdminIcon;
}

export interface AdminShellProps {
  links: AdminNavLink[];
  children: ReactNode;
}

export interface CurrentAdminNavLinksProps {
  links: AdminNavLink[];
  onNavigate: () => void;
}

export interface AdminNavLinksProps extends CurrentAdminNavLinksProps {
  pathname: string;
}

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
  payment: { status: PaymentStatus; method: "Mobile money" | "Card" | "Cash"; reference?: string };
  status: AdminOrderStatus;
  history: AdminOrderEvent[];
  /* note the customer left at checkout */
  customerNote?: string;
}

/* GET /api/admin/orders[/number] row: AdminOrder plus line totals, money, due date and payments */
export type AdminOrderView = import("@/types/api/orders").AdminOrderDto;

export interface AdminOrderDetailProps {
  /* order number, e.g. "EMF-24201" (the [id] route segment) */
  number: string;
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
  /* typed-size pricing; null when shoppers can't type their own size */
  customSize: CustomSize | null;
  /* the menu item (product type) it is listed under; typeCount is its published products (productHref) */
  typeId?: string;
  typeSlug?: string;
  typeName?: string;
  typeCount?: number;
  /* ISO date */
  updated: string;
}

/* The custom size section's fields as typed (strings, so a half-typed number stays as typed) */
export interface CustomSizeDraft {
  on: boolean;
  unit: SizeUnit;
  rate: string;
  minW: string;
  minH: string;
  maxW: string;
  maxH: string;
}

export interface CustomSizeFieldsProps {
  /* the form's useId, so field ids match `${id}-${errorKey}` */
  id: string;
  value: CustomSizeDraft;
  onChange: (patch: Partial<CustomSizeDraft>) => void;
  errors: Record<string, string>;
  /* the product price, for the example line */
  price: number;
}

export interface ProductEditorProps {
  /* product code (the [id] route segment); leave out when adding a new product */
  code?: string;
}

/* The product form once its data has loaded */
export interface ProductFormProps {
  /* undefined when adding a new product */
  product?: import("@/types/api/admin-catalog").AdminProductDetail;
  categories: AdminCategoryOption[];
  variations: import("@/types/api/admin-catalog").AdminVariationSet[];
  /* just created: show the "added" note */
  added?: boolean;
}

/* A product photo in the editor: saved already (url only), or chosen here and fitted (file kept so it can be refitted) */
export interface EditorPhoto {
  key: string;
  /* fitted preview (data URL) or the saved picture's address */
  url: string;
  name: string;
  /* the original file, for photos chosen in this visit */
  file?: File;
  /* set once the fitted picture has been uploaded */
  uploadId?: string;
}

/* Products list bulk actions bar */
export type ProductBulkAction = "publish" | "unpublish" | "delete";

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
  /* its menu items (product types), in order; filled by GET /api/admin/categories */
  types?: AdminProductType[];
}

/* A menu item (product type) in a category, e.g. Banners → "Backdrop banners". With 2+ published
   products the shop lists them at /shop/{category}/{slug}; with one it opens that product. */
export interface AdminProductType {
  id: string;
  categorySlug: string;
  /* the section it is listed under; none = not shown in the menu */
  groupSlug?: string;
  slug: string;
  name: string;
  intro: string;
  picture?: string;
  position: number;
  /* every product in it, drafts included */
  productCount: number;
  publishedCount: number;
}

/* category plus its groups and menu items, for the product editor's selects */
export interface AdminCategoryOption {
  slug: string;
  name: string;
  groups: string[];
  /* its menu items in order; groupName: the section it is under (the select's groups), count: products in it, drafts included */
  types?: { id: string; name: string; slug: string; groupName?: string; count: number }[];
}

/* A category's menu items on the categories page, section by section */
export interface CategoryMenuItemsProps {
  category: AdminCategory;
}

/* The menu items under one section on the categories page */
export interface ProductTypesPanelProps {
  category: AdminCategory;
  /* the section's slug; undefined lists the items with no section */
  groupSlug?: string;
  groupName: string;
  types: AdminProductType[];
}

/* Add or edit form for one menu item */
export interface ProductTypeFormProps {
  category: AdminCategory;
  groupSlug?: string;
  /* leave out to add a new one */
  type?: AdminProductType;
  onDone: () => void;
}

export interface CategoryRowProps {
  category: AdminCategory;
  index: number;
  total: number;
  others: Pick<AdminCategory, "slug" | "name">[];
  onMove: (from: number, to: number) => void;
  /* saves the edit form; throws an ApiError the form shows. toastId: the form's save toast, for the result */
  onSave: (category: AdminCategory, toastId: string) => Promise<void>;
  onToggle: (visible: boolean) => void;
  /* moveProductsTo: slug of the category that takes its products */
  onRemove: (slug: string, moveProductsTo?: string) => Promise<void>;
}

/* The one form for adding and editing a category, sections included */
export interface CategoryFormProps {
  /* the category being edited; leave out to add a new one */
  category?: AdminCategory;
  /* the other categories, so two can't share a name or web address */
  others: Pick<AdminCategory, "slug" | "name">[];
  /* throws an ApiError when the server refuses; the form shows it. Show the success on toastId
     (it replaces the form's "Uploading picture…" toast). */
  onSave: (category: AdminCategory, toastId: string) => Promise<void>;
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
  /* shoppers must pick a choice before buying; nothing is chosen for them */
  required?: boolean;
  /* how many products use it */
  productCount: number;
  categories: string[];
}

export interface VariationCardProps {
  variation: VariationSet;
  /* not saved yet: Save creates it, Delete only drops the draft */
  isDraft?: boolean;
  /* throws an ApiError the card shows */
  onSave: (variation: VariationSet) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}

/* ---------- Loading and errors (admin pages that read the API in the browser) ---------- */

export interface AdminLoadErrorProps {
  /* a query's error: always an ApiError at run time (the services throw errorManager.handle) */
  error: Error;
  onRetry?: () => void;
  /* shown instead when the record doesn't exist (404) */
  missing?: { back: { href: string; label: string }; noun: string };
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
  /* upload kind the form uses when it is saved. The picker itself never uploads: a newly chosen
     or re-fitted picture is a data: URL until the form's save sends it (usePendingPictures). */
  kind?: import("@/types/api/uploads").UploadKind;
}

/* ---------- Storefront content editors ---------- */

export interface SaveBarProps {
  /* unsaved edits exist */
  dirty: boolean;
  message: string | null;
  onDiscard: () => void;
  /* go back to the content the site launched with */
  onReset?: () => void;
  /* while set (e.g. "Uploading picture… 40%"), the save button shows it and can't be pressed */
  busy?: string | null;
}

export interface EditorProps<T> {
  initial: T;
}

export interface AdminIconProps {
  icon: AdminIcon;
}

export interface AdminPanelLayoutProps {
  children: ReactNode;
}

/* ---------- Orders, products and variations pages ---------- */

export type PaymentFilter = "all" | "paid" | "unpaid" | "refunded";

export interface ProductDeleteButtonProps {
  product: AdminProduct;
  onDelete: (id: string) => void;
}

export interface ChoicePreviewProps {
  choice: OptionChoice;
  display: OptionDisplay;
}

/* ---------- Settings page ---------- */

export interface Draft {
  contact: ContactSettings;
  socials: SocialLink[];
}

/* ---------- Item lists and item pages (courses, promotions, slides, products for sale) ---------- */

/* The parts of the site content that are lists of items, each with an id */
export type ListKey = "training" | "promos" | "heroSlides" | "readyItems";

export interface ItemPageProps {
  back: { href: string; label: string };
  title: string;
  description?: string;
  actions?: ReactNode;
  dirty: boolean;
  message: string | null;
  onSubmit: (e: FormEvent) => void;
  onDiscard: () => void;
  /* leave out for new items and items that can't be deleted */
  onDelete?: () => void;
  noun: string;
  /* passed to the save bar: what the save is doing while it can't be pressed */
  busy?: string | null;
  children: ReactNode;
}

export interface AddedNoteProps {
  show?: boolean;
  noun: string;
}

/* a read that failed, shown inline in place of the list or form */
export interface QueryErrorNoteProps {
  error: unknown;
}

/* What one tile shows */
export interface TileContent {
  /* picture area: a photo, drawing or coloured panel */
  media: ReactNode;
  title: string;
  /* short lines under the title, e.g. price and dates */
  lines?: ReactNode[];
  /* tag over the picture, e.g. "Sold out" or "30% off" */
  badge?: { label: string; tone: "ink" | "orange" | "cyan" };
  /* faded when hidden from the site */
  dimmed?: boolean;
}

export interface TileGridProps<T> {
  items: T[];
  getKey: (item: T) => string;
  /* page that opens when the tile is selected; leave undefined for tiles with no details */
  href: (item: T) => string | undefined;
  render: (item: T, index: number) => TileContent;
  /* on/off switch on each tile, saved straight away */
  toggle?: { label: string; checked: (item: T) => boolean; onChange: (item: T, on: boolean) => void };
  /* leave out for lists that can't be reordered (training) */
  onMove?: (from: number, to: number) => void;
  onDelete?: (item: T) => void;
  canDelete?: (item: T) => boolean;
  /* dashed "add" tiles at the end of the grid */
  addTiles: { label: string; href: string }[];
  /* name for one item in labels, e.g. "course" */
  noun: string;
  /* picture shape, e.g. "4 / 3" or "1 / 1" */
  mediaRatio?: string;
}

export interface DeleteControlProps {
  name: string;
  onDelete: () => void;
}

export interface TileFallbackProps {
  label: string;
  tone?: "cyan" | "ink" | "orange";
}

export interface AddButtonProps {
  href: string;
  label: string;
  variant?: "primary" | "secondary";
}

/* Products for sale */
export interface FormProps {
  initial: ReadyItem;
  isNew: boolean;
  /* every product, so web addresses stay unique and saving updates the list */
  all: ReadyItem[];
  /* the Shop page sections, for the "Shop section" menu */
  sections: import("./site").ReadySection[];
}

export interface ReadyItemEditorProps {
  itemId?: string;
  added?: boolean;
}

export interface PhotoStripProps {
  item: ReadyItem;
  onChange: (images: string[]) => void;
}

export interface SizeListProps {
  item: ReadyItem;
  onChange: (sizes: ReadySize[]) => void;
}

/* Promotions */
export interface DealFormProps {
  initial: PromoDeal;
  isNew: boolean;
}

export interface DealEditorProps {
  dealId?: string;
  added?: boolean;
}

export interface SalePageSettingsProps {
  initial: PromoPage;
}

/* Training courses */
export interface CourseFormProps {
  initial: TrainingSession;
  isNew: boolean;
}

export interface TrainingItemEditorProps {
  courseId?: string;
  added?: boolean;
}

/* Home page slides */
export type Editable = HeroImageSlide;
export type SlidePatch = Partial<Omit<HeroImageSlide, "kind">>;

export interface SlideFormProps {
  initial: Editable;
  isNew: boolean;
  all: HeroSlide[];
}

/* one optional field of a banner's text card */
export interface SlideTextFieldProps {
  id: string;
  label: string;
  value?: string;
  placeholder?: string;
  multiline?: boolean;
  error?: string;
  onChange: (value: string) => void;
  /* shown at the right of the label row, e.g. the alignment buttons */
  aside?: ReactNode;
  /* shown under the box, e.g. the colour chip */
  children?: ReactNode;
}

export interface BannerPreviewProps {
  slide: Editable;
}

/* one colour of a banner's text card: swatches, a colour picker and a hex box; empty means the default */
export interface SlideColorFieldProps {
  id: string;
  label: string;
  value?: string;
  /* shown on the "Default" swatch, e.g. the navy of the card */
  defaultColor: string;
  error?: string;
  onChange: (value: string | undefined) => void;
}

/* a colour chip that opens one colour's palette in a popover under it */
export interface SlideColorChipProps {
  id: string;
  label: string;
  value?: string;
  defaultColor: string;
  error?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (value: string | undefined) => void;
  /* which edge of the chip the popover lines up with; "end" for a chip on the right */
  placement?: "start" | "end";
}

/* the colour chips of a banner's text card, in the order they appear on it */
export interface SlideColorOption {
  key: HeroSlideColorKey;
  label: string;
}

/* the small Left / Center / Right / Justify buttons for one part of a banner's text card */
export interface SlideAlignFieldProps {
  /* the part's name in the button labels, e.g. "small line" */
  part: string;
  value: HeroSlideAlign;
  onChange: (value: HeroSlideAlign) => void;
}

/* the floating "Preview" button and sheet on phones and tablets */
export interface BannerPreviewSheetProps {
  slide: Editable;
}

export interface SlideEditorProps {
  slideId?: string;
  added?: boolean;
}

/* ---------- Shop page sections, banner and product colours (components/admin/ready) ---------- */

export interface ShopPageSettingsProps {
  initial: import("./site").ShopPage;
}

export interface ReadySectionFormProps {
  initial: import("./site").ReadySection;
  isNew: boolean;
  /* every section, so web addresses stay unique and the group headings can be offered */
  all: import("./site").ReadySection[];
}

export interface ReadySectionEditorProps {
  sectionId?: string;
  added?: boolean;
  /* group heading a new section starts with (from ?group=) */
  group?: string;
}

export interface ReadyColorListProps {
  colors: import("./site").ReadyColor[];
  onChange: (colors: import("./site").ReadyColor[]) => void;
  error?: string;
}

export interface ReadyColorRowProps {
  color: import("./site").ReadyColor;
  index: number;
  total: number;
  onChange: (patch: Partial<import("./site").ReadyColor>) => void;
  onMove: (to: number) => void;
  onRemove: () => void;
}

export interface SectionSelectProps {
  id: string;
  value?: string;
  sections: import("./site").ReadySection[];
  onChange: (sectionId: string | undefined) => void;
  error?: string;
}
