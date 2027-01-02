import type { ArtKind } from "./art";
import type { PrintSize } from "./product";

/* ---------- Settings the admin can change, shown on the storefront ---------- */

/* Business contact details, used by the footer, contact page and checkout */
export interface ContactSettings {
  phone: string;
  altPhone: string;
  /* international format, digits only, for wa.me links */
  whatsapp: string;
  email: string;
  /* short address shown to customers, e.g. "East Legon, Accra" */
  location: string;
  /* one line per row */
  hours: string[];
  /* what Google Maps searches for: a street address, business name or Ghana Post GPS code */
  mapQuery: string;
}

/* A deal on the /sale page and in the home page "on sale" row */
export interface PromoDeal {
  id: string;
  name: string;
  /* product page the deal links to */
  href: string;
  art: ArtKind;
  color?: string;
  /* uploaded photo; the product drawing is shown when empty */
  image?: string;
  /* normal price; leave empty for offers that aren't a price cut */
  was?: number;
  now: number;
  /* custom offer line, e.g. "Buy 10, get 2 free"; "30% off" is worked out when empty */
  offer?: string;
  /* what the price buys, e.g. "100 cards, classic matte" */
  unit: string;
  active: boolean;
}

/* Title and end date of the current promotion */
export interface PromoPage {
  title: string;
  intro: string;
  /* ISO date the deals end; empty for no end date */
  endsOn: string;
  /* banner picture at the top of /sale; empty for the stock photo */
  image?: string;
  /* how the banner sits in the header, and which part shows; filled and centred when missing */
  imageFit?: PhotoFit;
  imagePosition?: string;
  /* the header's background, "#rrggbb": beside the banner and shading it behind the words; black when missing */
  fillColor?: string;
  /* picture of the square Promotions block on the home page; the banner picture when empty */
  blockImage?: string;
  blockPosition?: string;
}

/* A training course people can apply for on /training */
export interface TrainingSession {
  id: string;
  title: string;
  description: string;
  price: number;
  /* e.g. "6 weeks" */
  duration: string;
  /* when it runs, e.g. "Saturdays, 9am to 1pm, from 10 January 2027" */
  period: string;
  /* places left; leave empty to hide */
  seats?: number;
  open: boolean;
}

/* One size of a ready-made item, e.g. "M" or "30 × 40 cm" */
export interface ReadySize {
  id: string;
  /* what the customer sees, e.g. "XL" or "30 × 40 cm (11.8 × 15.7 in)" */
  label: string;
  /* measured sizes keep their width × height in inches, like banner sizes */
  size?: PrintSize;
  /* added to the price when this size is chosen */
  priceDelta?: number;
  soldOut?: boolean;
}

/* A tile on the Shop page (e.g. "T-shirts"), listed under its group heading (e.g. "Clothing").
   Managed in the admin; /ready-made/c/{slug} lists its products. */
export interface ReadySection {
  id: string;
  slug: string;
  name: string;
  /* heading the tile sits under on the Shop page and in its side menu, e.g. "Clothing" */
  group: string;
  /* uploaded tile picture; the products' drawing is shown when there is none */
  picture?: string;
  position: number;
  visible: boolean;
}

/* A colour a Shop product comes in; picking it shows its own photo when it has one */
export interface ReadyColor {
  id: string;
  /* e.g. "Royal blue" */
  name: string;
  /* the swatch, "#rrggbb" */
  hex: string;
  image?: string;
}

/* The Shop page banner (site setting "shop_page"); empty image = the stock photo */
export interface ShopPage {
  image?: string;
  title: string;
  intro: string;
}

/* A finished product the studio has made and sells as it is, on /ready-made */
export interface ReadyItem {
  id: string;
  /* web address: /ready-made/{slug} */
  slug: string;
  name: string;
  description: string;
  price: number;
  /* earlier price, shown struck through; leave empty for none */
  was?: number;
  /* uploaded photos, first is the main one; the drawing is shown when there are none */
  images: string[];
  art: ArtKind;
  color?: string;
  /* empty when the item comes in one size */
  sizes: ReadySize[];
  /* group for the filter chips, e.g. "T-shirts" (replaced by sectionId; kept for old items) */
  tag?: string;
  /* the Shop page tile it is listed under (ReadySection id) */
  sectionId?: string;
  /* colours it comes in; empty = one colour, nothing to pick */
  colors: ReadyColor[];
  /* short note under the price, e.g. "Only 4 left" */
  stockNote?: string;
  /* sold out in every size */
  soldOut?: boolean;
  active: boolean;
  /* also shown in the "Ready to buy" row on the home page */
  featured: boolean;
}

export interface ReadyItemCardProps {
  item: ReadyItem;
}

export interface ReadyItemViewProps {
  slug: string;
}

export type PhotoShape = "square" | "portrait" | "landscape";
export type PhotoFit = "contain" | "cover";

/* Size every product photo is fitted to when it is uploaded */
export interface PhotoDefaults {
  shape: PhotoShape;
  fit: PhotoFit;
}

export interface ProductIconProps {
  kind: ArtKind;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export interface IconBadgeProps {
  kind: ArtKind;
  label?: string;
  size?: "md" | "sm";
  /* ink words, for a light header colour */
  ink?: boolean;
}

/* A photo behind a dark page header band */
export interface BandPhoto {
  src: string;
  /* CSS object-position, to keep the subject in frame */
  position?: string;
  /* "contain" shows the whole picture; filled and cropped when missing */
  fit?: PhotoFit;
  /* "#rrggbb" used for the band and its shade in place of black */
  fill?: string;
}

export interface HeaderPhotoProps {
  photo: BandPhoto;
  /* "side" darkens the left, where the text is; "even" darkens the whole band */
  shade?: "side" | "even";
  /* with a fill: how far into the page's column the words reach, in rem (40 when missing) */
  wordsEnd?: number;
  priority?: boolean;
}

/* A picture's size, and a square cut from it, in the picture's own pixels and the right way up */
export interface PictureSize {
  width: number;
  height: number;
}
export interface CropSquare {
  x: number;
  y: number;
  side: number;
}

/* How utils/imageFit resizes a picture */
export interface FitOptions {
  width: number;
  height: number;
  fit: PhotoFit;
  /* colour behind "contain" photos */
  background?: string;
}

export interface ReadyItemDetailsProps {
  item: ReadyItem;
  /* the Shop section it is listed under, for the breadcrumb */
  section?: ReadySection;
}

export type ReadyItemPageParams = PageProps<"/ready-made/[slug]">["params"];

export interface ReadyItemContentProps {
  params: ReadyItemPageParams;
}

export interface DealCardProps {
  deal: PromoDeal;
}

/* ---------- Shop page (/ready-made) storefront ---------- */

/* A group heading on the Shop page with its sections, e.g. Clothing → T-shirts, Polo shirts */
export interface ShopGroup {
  name: string;
  slug: string;
  sections: ReadySection[];
}

export interface ShopMenuProps {
  /* the section (or group) slug being shown */
  current?: string;
}

export interface ShopFrameProps {
  /* the section (or group) slug being shown, marked in the menu */
  current?: string;
  children: import("react").ReactNode;
}

export interface ShopSectionRowProps {
  group: ShopGroup;
  items: ReadyItem[];
}

export interface ShopSectionTileProps {
  section: ReadySection;
  items: ReadyItem[];
}

export interface ReadySectionViewProps {
  slug: string;
}

export type ReadySectionPageParams = PageProps<"/ready-made/c/[section]">["params"];

export interface ReadySectionContentProps {
  params: ReadySectionPageParams;
}

export interface ColorDotsProps {
  colors: ReadyColor[];
  /* how many swatches before "+n" */
  max?: number;
}

export interface ColorSwatchesProps {
  id: string;
  colors: ReadyColor[];
  value: string;
  onChange: (colorId: string) => void;
  error?: string;
}
