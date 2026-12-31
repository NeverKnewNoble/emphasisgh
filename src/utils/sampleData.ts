/* Sample content for the storefront. Replace with real products, prices and offers
   (or data from a CMS / API) before launch. */

import type { AccountLink, SampleAccount } from "@/types/account";
import type { ArtKind } from "@/types/art";
import type { AdminNavLink, AdminOrder } from "@/types/admin";
import type { Category } from "@/types/catalog";
import type { Bestseller, CategoryTile, Finish, HeroSlide, Promo, Proof, SocialLink } from "@/types/home";
import type { CategoryPicture, NavLink } from "@/types/navigation";
import type { BandPhoto, PhotoDefaults, PromoDeal, PromoPage, ReadyItem, ShopPage, TrainingSession } from "@/types/site";
import type { CustomSize, DeliveryOption, OptionGroup, ProductOverride, ProductTemplate } from "@/types/product";
import { sizeLabel } from "./pricing";

/* ---------- Business details ---------- */

export const CONTACT = {
  phone: "020 680 0707",
  phoneHref: "tel:+233206800707",
  /* international format, digits only, for wa.me links */
  whatsapp: "233206800707",
  altPhone: "059 968 8187",
  altPhoneHref: "tel:+233599688187",
  email: "hello@emfarsis.com",
  location: "Accra, Ghana",
  /* opening hours, one line per row on the contact page */
  hours: ["Mon to Fri, 8:30am to 5:30pm", "Saturday, 9:00am to 2:00pm"],
  /* what Google Maps searches for on the contact page map: replace with the studio's street address or plus code */
  mapQuery: "Accra, Ghana",
};

/* Social media pages, shown as icons in the footer and on the contact page.
   Placeholder addresses: replace with the real pages (an empty url hides the icon). */
export const SOCIAL_LINKS: SocialLink[] = [
  { network: "facebook", url: "https://facebook.com/emfarsis" },
  { network: "instagram", url: "https://instagram.com/emfarsis" },
  { network: "tiktok", url: "https://tiktok.com/@emfarsis" },
  { network: "x", url: "https://x.com/emfarsis" },
  { network: "whatsapp", url: `https://wa.me/${CONTACT.whatsapp}` },
];

export const SALE_ENDS = "8 December";

/* ---------- Navigation ---------- */

export const NAV_CATEGORIES: NavLink[] = [
  { label: "All Products", href: "/shop" },
  { label: "Business Cards & Stationery", href: "/shop/business-cards" },
  { label: "Digital Printing", href: "/shop/digital-printing" },
  { label: "Large Format & Signage", href: "/shop/large-format" },
  { label: "T-shirts & Apparel", href: "/shop/apparel" },
  { label: "Mugs & Gifts", href: "/shop/mugs-gifts" },
  { label: "Branding & Promo Items", href: "/shop/promotional" },
  { label: "Shop", href: "/ready-made" },
  { label: "Promotions", href: "/sale" },
  { label: "Training", href: "/training" },
];

/* Account dropdown in the navbar, shown when signed in */
export const ACCOUNT_LINKS: AccountLink[] = [
  { label: "My profile", href: "/account/profile", icon: "profile" },
  { label: "My orders", href: "/account/orders", icon: "orders" },
  { label: "Cart", href: "/account/cart", icon: "cart" },
  { label: "Favourites", href: "/account/favourites", icon: "favourites" },
  { label: "Saved designs", href: "/account/designs", icon: "designs" },
];
/* The footer's main links, in one row beside the logo */
export const FOOTER_LINKS: NavLink[] = [
  { label: "All products", href: "/shop" },
  { label: "Shop", href: "/ready-made" },
  { label: "Promotions", href: "/sale" },
  { label: "Training", href: "/training" },
  { label: "Track an order", href: "/account/orders" },
  { label: "Contact", href: "/contact" },
];

/* Photo beside the footer's contact details. Stock photo (Pexels, free licence):
   replace with a photo of the studio when one is ready. */
export const FOOTER_PHOTO = { src: "/images/categories/large-format.jpg", alt: "A wide-format printer printing posters" };

/* Search: quick links on the search page, and everyday words that mean a product name
   (keys and values are matched in their singular form) */
export const POPULAR_SEARCHES = ["Business cards", "Flyers", "T-shirts", "Roll-up banners", "Stickers", "Mugs"];

export const SEARCH_SYNONYMS: Record<string, string[]> = {
  tee: ["tshirt"],
  shirt: ["tshirt", "polo"],
  hoodie: ["sweatshirt"],
  cap: ["hat"],
  leaflet: ["flyer"],
  flier: ["flyer"],
  rollup: ["roll"],
  sign: ["signage", "banner"],
  cup: ["mug"],
  label: ["sticker"],
  merch: ["promo", "giveaway"],
  funeral: ["programme"],
  program: ["programme"],
  logo: ["branded"],
};

/* ---------- Home page ---------- */

/* Background photo of the "Ready to put your brand in print?" banner at the foot of the home page.
   Stock photo (Pexels, free licence): replace with a photo of the studio when one is ready. */
/* Behind the deals band on the home page and the top of the deals page */
export const DEALS_PHOTO: BandPhoto = { src: "/images/deals.jpg", position: "60% 50%" };

/* Header band of the /ready-made page: replace with a photo of the studio's own products */
export const READY_MADE_PHOTO: BandPhoto = { src: "/images/headers/apparel.jpg" };

export const SHOP_CTA_PHOTO = { src: "/images/shop-cta.jpg", position: "70% 50%" };

/* Photos behind the dark header bands of the shop, category, search, contact and training pages.
   Stock photos (Pexels and Unsplash, free licences): replace with photos of EMFARSIS's own work when ready. */
export const HEADER_PHOTOS = {
  shop: { src: "/images/headers/all-products.jpg" },
  search: { src: "/images/headers/search.jpg", position: "50% 60%" },
  contact: { src: "/images/headers/contact.jpg", position: "70% 50%" },
  training: { src: "/images/headers/training.jpg", position: "60% 30%" },
  categories: {
    "business-cards": { src: "/images/headers/business-cards-band.jpg", position: "100% 50%" },
    "digital-printing": { src: "/images/headers/digital-printing.jpg", position: "60% 45%" },
    "large-format": { src: "/images/headers/large-format.jpg" },
    apparel: { src: "/images/headers/apparel.jpg", position: "60% 50%" },
    "mugs-gifts": { src: "/images/headers/mugs-gifts.jpg", position: "50% 65%" },
    promotional: { src: "/images/headers/promotional.jpg" },
    stickers: { src: "/images/headers/stickers.jpg", position: "50% 40%" },
  } as Record<string, BandPhoto>,
};

/* The icon standing for each category in the All products header */
export const CATEGORY_ICONS: Record<string, ArtKind> = {
  apparel: "tee",
  "business-cards": "cards",
  "digital-printing": "flyers",
  "large-format": "rollup",
  "mugs-gifts": "mug",
  promotional: "pen",
  stickers: "stickers",
};

/* Category photos for the category bar's drop-down panels, keyed by category slug
   ("all" is the All Products panel). Stock photos (Pexels and Unsplash, free licences): replace with
   photos of EMFARSIS's own work when they are ready. */
export const CATEGORY_PHOTOS: Record<string, CategoryPicture> = {
  all: { src: "/images/categories/all-products.jpg" },
  "business-cards": { src: "/images/categories/business-cards-emfarsis.jpg" },
  "digital-printing": { src: "/images/categories/digital-printing.jpg", position: "50% 60%" },
  "large-format": { src: "/images/categories/large-format.jpg" },
  apparel: { src: "/images/categories/apparel.jpg" },
  "mugs-gifts": { src: "/images/categories/mugs-gifts.jpg", position: "50% 70%" },
  promotional: { src: "/images/categories/promotional.jpg" },
  stickers: { src: "/images/categories/stickers.jpg" },
};

/* Shop page (/ready-made) banner until the admin sets one (site setting "shop_page"); no image = READY_MADE_PHOTO */
export const SHOP_PAGE: ShopPage = {
  title: "Shop",
  intro: "T-shirts, caps, mugs and more, designed and made in our studio. Already printed and ready to buy.",
};

export const PROMO_PAGE: PromoPage = {
  title: "Promotions",
  intro: "Our best prices of the year on cards, flyers, banners, mugs and stickers. Order before the sale ends; printing can follow later.",
  endsOn: "2026-12-08",
};

/* Finished products on the /ready-made page. Samples: the studio replaces them with its own,
   with photos, on the admin "Products for sale" page. */
const CLOTHING_SIZES = ["S", "M", "L", "XL", "XXL"].map((s) => ({ id: s.toLowerCase(), label: s }));

export const READY_ITEMS: ReadyItem[] = [
  {
    id: "ready-accra-tee",
    slug: "accra-to-the-world-tee",
    name: "“Accra to the World” T-shirt",
    description: "Our own design, screen printed on a soft 160gsm cotton tee. Unisex regular fit.",
    price: 120,
    images: [],
    art: "tee",
    colors: [],
    color: "#111111",
    sizes: CLOTHING_SIZES.map((s) => (s.id === "xxl" ? { ...s, soldOut: true } : s)),
    tag: "T-shirts",
    active: true,
    featured: true,
  },
  {
    id: "ready-kente-cap",
    slug: "kente-trim-cap",
    name: "Kente trim cap",
    description: "Embroidered cotton cap with a kente strip on the peak. One size, adjustable strap.",
    price: 90,
    was: 110,
    images: [],
    art: "cap",
    colors: [],
    color: "#07aaf7",
    sizes: [],
    tag: "Caps",
    stockNote: "Only 6 left",
    active: true,
    featured: true,
  },
  {
    id: "ready-motivation-mug",
    slug: "rise-and-grind-mug",
    name: "“Rise and grind” mug",
    description: "11oz ceramic mug, printed both sides. Dishwasher safe.",
    price: 65,
    images: [],
    art: "mug",
    colors: [],
    sizes: [],
    tag: "Mugs",
    active: true,
    featured: true,
  },
  {
    id: "ready-black-star-print",
    slug: "black-star-framed-print",
    name: "Black Star framed print",
    description: "Giclée print of our Black Star artwork on 250gsm matte paper, in a black wooden frame with glass.",
    price: 150,
    images: [],
    art: "frame",
    colors: [],
    /* measured sizes, kept in inches and shown in cm and inches like the banner sizes */
    sizes: [
      { w: 8, h: 10 },
      { w: 12, h: 16, priceDelta: 60 },
      { w: 16, h: 20, priceDelta: 120, soldOut: true },
    ].map(({ w, h, ...rest }) => ({ id: `${w}x${h}`, label: sizeLabel({ w, h }), size: { w, h }, ...rest })),
    tag: "Wall art",
    active: true,
    featured: false,
  },
  {
    id: "ready-ghana-tote",
    slug: "ghana-map-tote",
    name: "Ghana map tote bag",
    description: "Heavy canvas tote with a printed map of Ghana. Fits a laptop.",
    price: 70,
    images: [],
    art: "tote",
    colors: [],
    sizes: [],
    tag: "Bags",
    active: true,
    featured: false,
  },
];

/* Courses on the /training page. Sample courses: replace with the real ones on the admin Training page. */
export const TRAINING_SESSIONS: TrainingSession[] = [
  {
    id: "graphic-design",
    title: "Graphic design for beginners",
    description: "Learn CorelDRAW and Photoshop from scratch: flyers, logos, business cards and social media posts, with real print jobs from our studio.",
    price: 1500,
    duration: "6 weeks",
    period: "Saturdays, 9am to 1pm, from 10 January 2027",
    seats: 12,
    open: true,
  },
  {
    id: "screen-printing",
    title: "T-shirt and screen printing",
    description: "Hands-on training in screen printing, heat transfer and vinyl cutting on T-shirts, caps and bags. Materials are included.",
    price: 1200,
    duration: "2 weeks",
    period: "Weekdays, 10am to 3pm, from 3 February 2027",
    seats: 8,
    open: true,
  },
  {
    id: "print-business",
    title: "Starting a printing business",
    description: "Pricing jobs, choosing machines, finding customers and running a small print shop. For new and growing businesses.",
    price: 800,
    duration: "1 day",
    period: "Saturday 6 March 2027, 9am to 4pm",
    open: true,
  },
];

/* Size product photos are fitted to when they are uploaded */
export const PHOTO_DEFAULTS: PhotoDefaults = { shape: "square", fit: "contain" };

/* No default slides: the hero shows only the banners uploaded on the admin Home page */
export const HERO_SLIDES: HeroSlide[] = [];

export const FINISH_DISCOUNT = 0.3;

export const FINISHES: Finish[] = [
  { slug: "matte", name: "Classic matte", detail: "350gsm, soft no-glare finish", was: 150, front: "#ffffff", back: "#111111", text: "#111111" },
  { slug: "gloss", name: "High gloss", detail: "Bright colour, shiny coat", was: 160, front: "#07aaf7", back: "#ffffff", text: "#ffffff", effect: "gloss" },
  { slug: "spot-uv", name: "Spot UV", detail: "Raised gloss on your logo", was: 260, front: "#111111", back: "#ff6600", text: "#ffffff", effect: "spot" },
  { slug: "foil", name: "Gold foil", detail: "Metallic foil on name and logo", was: 320, front: "#111111", back: "#f2f4f6", text: "#ffffff", effect: "foil" },
  { slug: "kraft", name: "Kraft", detail: "Recycled brown board", was: 180, front: "#c9a678", back: "#111111", text: "#2a2117", effect: "kraft" },
  { slug: "rounded", name: "Rounded corners", detail: "Matte card, soft corners", was: 170, front: "#ffffff", back: "#ff6600", text: "#111111", rounded: true },
  { slug: "linen", name: "Linen texture", detail: "Woven feel, heavy stock", was: 200, front: "#fbfaf7", back: "#07aaf7", text: "#111111", effect: "linen" },
];

/* Business cards are one product: each finish is a choice in its "Type" option, priced from the finish's
   100-card price. Links can preselect one with ?type=<finish slug>, e.g. /shop/business-cards/cards?type=foil */
export const BUSINESS_CARD_BASE = FINISHES[0].was / 100;
export const BUSINESS_CARD_TYPES: OptionGroup = {
  id: "type",
  label: "Type",
  display: "card",
  choices: FINISHES.map((f) => ({
    id: f.slug,
    label: f.name,
    detail: f.detail,
    priceDelta: Math.round(f.was - FINISHES[0].was) / 100 || undefined,
  })),
};
export const businessCardHref = (type: string) => `/shop/business-cards/cards?type=${type}`;

export const CATEGORY_TILES: CategoryTile[] = [
  { label: "Promotions", href: "/sale", art: "deals", tone: "bg-orange" },
  { label: "Business cards & stationery", href: "/shop/business-cards", art: "cards" },
  { label: "Flyers & brochures", href: "/shop/digital-printing", art: "brochure" },
  { label: "Banners & signage", href: "/shop/large-format", art: "rollup" },
  { label: "T-shirts & apparel", href: "/shop/apparel", art: "tee", color: "#ffffff" },
  { label: "Mugs & gifts", href: "/shop/mugs-gifts", art: "mug", color: "#ffffff" },
  { label: "Stickers & labels", href: "/shop/stickers", art: "stickers" },
  { label: "Branded promo items", href: "/shop/promotional", art: "promo-items" },
];

export const PROMOS: Promo[] = [
  {
    id: "promo-apparel",
    kicker: "T-shirts & apparel",
    title: "Buy 10 printed T-shirts, get 2 free",
    body: "Kit out your team, church group or event crew in your own design.",
    cta: "Shop T-shirts",
    href: "/shop/apparel",
    tone: "bg-cyan",
    art: "tees",
  },
  {
    id: "promo-mugs",
    kicker: "Mugs & gifts",
    title: "20% off branded mugs",
    body: "Your logo or photo on a mug, ready for clients, staff or Christmas gifts.",
    cta: "Shop mugs",
    href: "/shop/mugs-gifts",
    tone: "bg-orange",
    art: "mugs",
  },
];

export const BESTSELLERS: Bestseller[] = [
  { name: "A5 flyers", href: "/shop/digital-printing/a5-flyers", art: "flyers", was: 300, now: 225, unit: "100 flyers, double-sided", offer: "25% off" },
  { name: "Roll-up banners", href: "/shop/large-format/roll-up", art: "rollup", was: 650, now: 390, unit: "85 × 200cm, stand and bag included", offer: "40% off" },
  { name: "Printed T-shirts", href: "/shop/apparel/t-shirts", art: "tee", color: "#ffffff", now: 85, unit: "Each, one-colour print", offer: "Buy 10, get 2 free" },
  { name: "Custom mugs", href: "/shop/mugs-gifts/mugs", art: "mug", color: "#ffffff", was: 60, now: 48, unit: "Each, 11oz ceramic", offer: "20% off" },
  { name: "Sticker sheets", href: "/shop/stickers/sheets", art: "stickers", was: 120, now: 78, unit: "10 A4 sheets", offer: "35% off" },
  { name: "Business cards", href: "/shop/business-cards", art: "cards", was: 150, now: 105, unit: "100 cards, classic matte", offer: "30% off" },
];

/* Deals on the /sale page and the home page "on sale" row. The admin edits these on the Promotions page. */
export const PROMO_DEALS: PromoDeal[] = BESTSELLERS.map((b) => ({
  id: b.href.split("/").pop() ?? b.name,
  name: b.name,
  href: b.href,
  art: b.art,
  color: b.color,
  was: b.was,
  now: b.now,
  unit: b.unit,
  // the percentage is worked out from the prices; keep only offers that aren't a price cut
  offer: b.was === undefined ? b.offer : undefined,
  active: true,
}));

/* ---------- Auth pages ---------- */

/* Printed pieces scattered across the brand panel, like proofs on a desk */
export const AUTH_PROOFS: Proof[] = [
  { art: "cards", tone: "bg-ink", className: "left-[6%] top-[8%] w-[40%] -rotate-6" },
  { art: "tee", color: "#ffffff", tone: "bg-orange", className: "right-[6%] top-[14%] w-[38%] rotate-[5deg]" },
  { art: "mug", color: "#ffffff", tone: "bg-ink", className: "left-[14%] bottom-[10%] w-[36%] rotate-[4deg]" },
  { art: "flyers", tone: "bg-paper", className: "right-[10%] bottom-[6%] w-[40%] -rotate-3" },
];

/* ---------- Catalogue ---------- */

/* Brand colours used for product illustrations */
const C = { white: "#ffffff", ink: "#111111", cyan: "#07aaf7", orange: "#ff6600", paper: "#f2f4f6", canvas: "#efe6d2" };

export const CATEGORIES: Category[] = [
  {
    slug: "apparel",
    name: "Clothing & bags",
    title: "Custom clothing & bags",
    intro:
      "Put your logo or design on T-shirts, polos, caps and bags. Order one for yourself or a few hundred for your team, church or event.",
    highlights: [
      { art: "cap", color: C.ink, tone: "bg-orange" },
      { art: "tote", color: C.canvas, tone: "bg-cyan" },
      { art: "tee", color: C.white, tone: "bg-paper" },
    ],
    groups: [
      {
        slug: "clothing",
        name: "Clothing",
        allLabel: "Shop all clothing",
        items: [
          { slug: "t-shirts", name: "T-shirts", art: "tee", color: C.white },
          { slug: "polo-shirts", name: "Polo shirts", art: "polo", color: C.cyan },
          { slug: "jackets", name: "Jackets", art: "jacket", color: C.ink },
          { slug: "sweatshirts-hoodies", name: "Sweatshirts & hoodies", art: "hoodie", color: C.orange },
          { slug: "activewear", name: "Activewear", art: "tee", color: C.cyan },
          { slug: "dress-shirts", name: "Dress shirts", art: "shirt", color: C.white },
          { slug: "tank-tops", name: "Tank tops", art: "tank", color: C.ink },
          { slug: "pants-shorts", name: "Pants & shorts", art: "shorts", color: C.ink },
          { slug: "aprons", name: "Aprons", art: "apron", color: C.ink },
          { slug: "clothing-accessories", name: "Clothing accessories", art: "wristband", color: C.orange },
        ],
      },
      {
        slug: "hats",
        name: "Hats & headwear",
        allLabel: "See all hats",
        items: [
          { slug: "baseball-caps", name: "Baseball caps", art: "cap", color: C.ink },
          { slug: "trucker-caps", name: "Trucker caps", art: "cap", color: C.white },
          { slug: "performance-caps", name: "Performance caps", art: "cap", color: C.cyan },
          { slug: "beanies", name: "Beanies", art: "beanie", color: C.orange },
          { slug: "visors", name: "Visors", art: "visor", color: C.white },
        ],
      },
      {
        slug: "bags",
        name: "Bags",
        allLabel: "Shop all bags",
        items: [
          { slug: "tote-bags", name: "Tote bags", art: "tote", color: C.canvas },
          { slug: "drawstring-bags", name: "Drawstring bags", art: "drawstring", color: C.white },
          { slug: "backpacks", name: "Backpacks", art: "backpack", color: C.ink },
          { slug: "laptop-bags", name: "Laptop bags", art: "laptop-bag", color: C.ink },
          { slug: "travel-gym-bags", name: "Travel & gym bags", art: "duffel", color: C.cyan },
          { slug: "cooler-bags", name: "Cooler bags", art: "laptop-bag", color: C.orange },
        ],
      },
    ],
  },
  {
    slug: "business-cards",
    name: "Business cards & stationery",
    title: "Business cards & stationery",
    intro:
      "Cards, letterheads and office print that make your business look established. Choose a finish, upload your design or let us create one.",
    highlights: [
      { art: "cards", tone: "bg-ink" },
      { art: "letterhead", color: C.cyan, tone: "bg-orange" },
      { art: "notepad", color: C.orange, tone: "bg-paper" },
    ],
    groups: [
      {
        slug: "business-cards",
        name: "Business cards",
        allLabel: "Shop all business cards",
        items: [
          /* one product; the finishes are its "Type" option (see PRODUCT_OVERRIDES) */
          { slug: "cards", name: "Business cards", art: "cards" },
        ],
      },
      {
        slug: "stationery",
        name: "Stationery",
        allLabel: "Shop all stationery",
        items: [
          { slug: "letterheads", name: "Letterheads", art: "letterhead", color: C.cyan },
          { slug: "envelopes", name: "Envelopes", art: "envelope", color: C.orange },
          { slug: "notepads", name: "Notepads", art: "notepad", color: C.ink },
          { slug: "receipt-books", name: "Receipt & invoice books", art: "notepad", color: C.cyan },
          { slug: "id-cards", name: "ID cards", art: "id-card", color: C.cyan },
          { slug: "calendars", name: "Calendars", art: "calendar", color: C.ink },
        ],
      },
    ],
  },
  {
    slug: "digital-printing",
    name: "Flyers & brochures",
    title: "Flyers, brochures & booklets",
    intro:
      "Everyday print for promotions, events and services. Sharp colour on quality paper, ready in a few days.",
    highlights: [
      { art: "flyers", tone: "bg-cyan" },
      { art: "booklet", color: C.orange, tone: "bg-paper" },
      { art: "brochure", tone: "bg-ink" },
    ],
    groups: [
      {
        slug: "flyers",
        name: "Flyers & leaflets",
        allLabel: "Shop all flyers",
        items: [
          { slug: "a5-flyers", name: "A5 flyers", art: "flyers" },
          { slug: "a4-flyers", name: "A4 flyers", art: "poster", color: C.cyan },
          { slug: "a6-flyers", name: "A6 flyers", art: "flyers" },
          { slug: "folded-leaflets", name: "Folded leaflets", art: "brochure" },
        ],
      },
      {
        slug: "brochures",
        name: "Brochures & booklets",
        allLabel: "Shop all brochures",
        items: [
          { slug: "tri-fold-brochures", name: "Tri-fold brochures", art: "brochure" },
          { slug: "booklets", name: "Booklets", art: "booklet", color: C.cyan },
          { slug: "programmes", name: "Event & funeral programmes", art: "booklet", color: C.ink },
          { slug: "menus", name: "Menus", art: "booklet", color: C.orange },
        ],
      },
    ],
  },
  {
    slug: "large-format",
    name: "Banners & signage",
    title: "Banners, signs & posters",
    intro:
      "Big, bold print for shopfronts, launches, church programmes and events. Indoor and outdoor materials that stand up to the weather.",
    highlights: [
      { art: "rollup", tone: "bg-paper" },
      { art: "banner", color: C.orange, tone: "bg-ink" },
      { art: "sign", color: C.cyan, tone: "bg-orange" },
    ],
    groups: [
      {
        slug: "banners",
        name: "Banners",
        allLabel: "Shop all banners",
        items: [
          { slug: "roll-up", name: "Roll-up banners", art: "rollup" },
          { slug: "vinyl-banners", name: "Vinyl banners", art: "banner", color: C.orange },
          { slug: "backdrop-banners", name: "Backdrop banners", art: "banner", color: C.ink },
          { slug: "mesh-banners", name: "Mesh banners", art: "banner", color: C.cyan },
        ],
      },
      {
        slug: "signs",
        name: "Signs",
        allLabel: "Shop all signs",
        items: [
          { slug: "shop-signs", name: "Shop signs", art: "sign", color: C.ink },
          { slug: "foam-boards", name: "Foam boards", art: "sign", color: C.white },
          { slug: "window-graphics", name: "Window graphics", art: "sign", color: C.cyan },
        ],
      },
      {
        slug: "posters",
        name: "Posters",
        allLabel: "Shop all posters",
        items: [
          { slug: "a3-posters", name: "A3 posters", art: "poster", color: C.orange },
          { slug: "a2-posters", name: "A2 posters", art: "poster", color: C.ink },
          { slug: "a1-posters", name: "A1 posters", art: "poster", color: C.cyan },
          /* like Vistaprint's posters: one product with every size and paper (the A3/A2/A1 items are drafts) */
          { slug: "custom-posters", name: "Custom posters", art: "poster", color: C.orange },
        ],
      },
    ],
  },
  {
    slug: "mugs-gifts",
    name: "Mugs & gifts",
    title: "Mugs, drinkware & gifts",
    intro:
      "Personalised gifts for clients, staff and family. Add a logo, a photo or a message for weddings, birthdays and end-of-year thank-yous.",
    highlights: [
      { art: "mug", color: C.white, tone: "bg-orange" },
      { art: "bottle", color: C.ink, tone: "bg-cyan" },
      { art: "frame", color: C.ink, tone: "bg-paper" },
    ],
    groups: [
      {
        slug: "drinkware",
        name: "Drinkware",
        allLabel: "Shop all drinkware",
        items: [
          { slug: "mugs", name: "Mugs", art: "mug", color: C.white },
          { slug: "magic-mugs", name: "Colour-changing mugs", art: "mug", color: C.ink },
          { slug: "water-bottles", name: "Water bottles", art: "bottle", color: C.cyan },
          { slug: "flasks", name: "Flasks", art: "bottle", color: C.ink },
        ],
      },
      {
        slug: "gifts",
        name: "Gifts & keepsakes",
        allLabel: "Shop all gifts",
        items: [
          { slug: "photo-frames", name: "Photo frames", art: "frame", color: C.ink },
          { slug: "wall-calendars", name: "Wall calendars", art: "calendar", color: C.cyan },
          { slug: "souvenirs", name: "Wedding & event souvenirs", art: "tote", color: C.white },
        ],
      },
    ],
  },
  {
    slug: "promotional",
    name: "Branded promo items",
    title: "Branded promotional items",
    intro:
      "Giveaways people actually keep. Pens, lanyards, umbrellas and more, printed with your logo for launches, conferences and campaigns.",
    highlights: [
      { art: "umbrella", color: C.cyan, tone: "bg-paper" },
      { art: "lanyard", color: C.orange, tone: "bg-ink" },
      { art: "pen", color: C.cyan, tone: "bg-orange" },
    ],
    groups: [
      {
        slug: "giveaways",
        name: "Giveaways",
        allLabel: "Shop all giveaways",
        items: [
          { slug: "pens", name: "Pens", art: "pen", color: C.cyan },
          { slug: "lanyards", name: "Lanyards", art: "lanyard", color: C.orange },
          { slug: "wristbands", name: "Wristbands", art: "wristband", color: C.cyan },
          { slug: "umbrellas", name: "Umbrellas", art: "umbrella", color: C.orange },
          { slug: "notebooks", name: "Notebooks", art: "notepad", color: C.orange },
        ],
      },
    ],
  },
  {
    slug: "stickers",
    name: "Stickers & labels",
    title: "Stickers & labels",
    intro:
      "Product labels, packaging stickers and fun die-cuts. Waterproof options for bottles, jars and anything that lives in the fridge.",
    highlights: [
      { art: "stickers", tone: "bg-orange" },
      { art: "label-roll", color: C.cyan, tone: "bg-paper" },
      { art: "label-roll", color: C.orange, tone: "bg-ink" },
    ],
    groups: [
      {
        slug: "stickers",
        name: "Stickers",
        allLabel: "Shop all stickers",
        items: [
          { slug: "single", name: "Single stickers", art: "stickers" },
          { slug: "sheets", name: "Sticker sheets", art: "stickers" },
          { slug: "die-cut", name: "Die-cut stickers", art: "stickers" },
          { slug: "round-stickers", name: "Round stickers", art: "label-roll", color: C.ink },
        ],
      },
      {
        slug: "labels",
        name: "Labels",
        allLabel: "Shop all labels",
        items: [
          { slug: "roll-labels", name: "Roll labels", art: "label-roll", color: C.cyan },
          { slug: "product-labels", name: "Product labels", art: "label-roll", color: C.orange },
          { slug: "bottle-labels", name: "Bottle labels", art: "bottle", color: C.white },
        ],
      },
    ],
  },
];

/* ---------- Product details ---------- */

export const DELIVERY_OPTIONS: DeliveryOption[] = [
  { id: "pickup", label: "Pickup", timing: "From our Accra studio when ready", price: "Free", fee: 0 },
  { id: "accra", label: "Delivery in Accra", timing: "1 working day after printing", price: "GH₵ 30", fee: 30 },
  { id: "outside", label: "Delivery outside Accra", timing: "2 to 3 working days after printing", price: "GH₵ 60", fee: 60 },
];

/* Rush order: printed ahead of the queue for this share of the order subtotal */
export const RUSH_ORDER = { rate: 0.2, timing: "Ready in 1 working day, or same day when ordered before 10am" };

const GARMENT_COLOURS: OptionGroup = {
  id: "colour",
  label: "Colour",
  display: "swatch",
  choices: [
    { id: "white", label: "White", hex: "#ffffff" },
    { id: "black", label: "Black", hex: "#111111" },
    { id: "navy", label: "Navy", hex: "#1f2a44" },
    { id: "royal", label: "Royal blue", hex: "#2c5fd6" },
    { id: "sky", label: "Sky blue", hex: "#07aaf7" },
    { id: "red", label: "Red", hex: "#c8102e" },
    { id: "orange", label: "Orange", hex: "#ff6600" },
    { id: "yellow", label: "Gold yellow", hex: "#f5c400" },
    { id: "green", label: "Forest green", hex: "#1e7b4f" },
    { id: "grey", label: "Sport grey", hex: "#9aa0a8" },
    { id: "maroon", label: "Maroon", hex: "#6b1f2a" },
    { id: "purple", label: "Purple", hex: "#5b2a86" },
  ],
};

const SIDES = (extra: number): OptionGroup => ({
  id: "sides",
  label: "Print sides",
  display: "pill",
  choices: [
    { id: "front", label: "Front only" },
    { id: "both", label: "Front and back", priceDelta: extra },
  ],
});

/* Shape, size and material for every sticker and label: the shape and material change the product picture */
const STICKER_OPTIONS: OptionGroup[] = [
  {
    id: "shape",
    label: "Shape",
    display: "shape",
    choices: [
      { id: "circle", label: "Circle" },
      { id: "square", label: "Square" },
      { id: "rectangle", label: "Rectangle" },
      { id: "oval", label: "Oval" },
      { id: "heart", label: "Heart" },
      { id: "star", label: "Star" },
      { id: "hexagon", label: "Hexagon" },
      { id: "bubble", label: "Text bubble" },
      { id: "starburst", label: "Starburst" },
      { id: "arch", label: "Arch" },
      { id: "jar", label: "Jar" },
      { id: "die-cut", label: "Custom (cut to your design)", priceDelta: 0.3 },
    ],
  },
  {
    id: "size",
    label: "Size",
    display: "pill",
    choices: [
      { id: "4", label: "4 × 4cm" },
      { id: "5", label: "5 × 5cm", priceDelta: 0.2 },
      { id: "7", label: "7.5 × 7.5cm", priceDelta: 0.5 },
      { id: "10", label: "10 × 10cm", priceDelta: 0.9 },
      { id: "12", label: "12.5 × 12.5cm", priceDelta: 1.4 },
    ],
  },
  {
    id: "material",
    label: "Material",
    display: "material",
    choices: [
      { id: "white-vinyl", label: "White vinyl", detail: "Waterproof and tough. Our most popular choice." },
      { id: "paper", label: "White paper", detail: "Matte and easy to write on. For dry, indoor use." },
      { id: "clear", label: "Clear vinyl", detail: "See-through background for glass, bottles and windows.", priceDelta: 0.3 },
      { id: "gold", label: "Gold foil", detail: "Metallic gold shine for premium packaging.", priceDelta: 0.8 },
      { id: "silver", label: "Silver foil", detail: "Metallic silver for a sleek, modern look.", priceDelta: 0.8 },
      { id: "holographic", label: "Holographic", detail: "Rainbow shimmer that changes as it catches the light.", priceDelta: 1 },
    ],
  },
];

export const PRODUCT_TEMPLATES: Record<string, ProductTemplate> = {
  apparel: {
    unitLabel: "piece",
    defaultPrice: 85,
    turnaround: "Ready in 3 to 5 working days",
    summary: "{name} printed with your logo, artwork or message. Great for staff uniforms, church groups, events and giveaways.",
    tiers: [
      { qty: 1, discount: 0 },
      { qty: 10, discount: 0.05 },
      { qty: 25, discount: 0.1 },
      { qty: 50, discount: 0.15 },
      { qty: 100, discount: 0.2 },
    ],
    options: [
      GARMENT_COLOURS,
      {
        id: "size",
        label: "Size",
        display: "pill",
        choices: ["S", "M", "L", "XL", "XXL"].map((s) => ({ id: s.toLowerCase(), label: s })),
      },
      SIDES(25),
      {
        id: "method",
        label: "Print method",
        display: "card",
        choices: [
          { id: "dtg", label: "Full-colour print", detail: "Any number of colours, photos and gradients. Soft feel, best for small orders." },
          { id: "screen", label: "Screen printing", detail: "One or two solid colours. Bold and long-lasting, best value from 25 pieces." },
          { id: "embroidery", label: "Embroidery", detail: "Stitched logo with a premium raised finish. Best for small logos.", priceDelta: 30 },
        ],
      },
      {
        id: "location",
        label: "Print location",
        display: "pill",
        choices: [
          { id: "full-chest", label: "Full chest" },
          { id: "left-chest", label: "Left chest" },
        ],
      },
    ],
    highlights: [
      "Your logo, artwork or text printed in sharp, lasting colour",
      "Mix sizes in one order at the same price",
      "Free artwork check before anything is printed",
      "Washes well when turned inside out on a cool cycle",
    ],
    storyTitle: "Wear your brand with confidence",
    story: [
      { title: "Made for teams and events", body: "Kit out staff, volunteers, church groups or a birthday crew in matching pieces. Order a single sample first, then scale up when you are happy." },
      { title: "Help with your design", body: "Send us your logo or an idea on WhatsApp. Our designers will place it, adjust colours for the garment and send a proof before printing." },
    ],
    specs: [
      { label: "Print area", value: "Up to 28 × 35cm on the front" },
      { label: "Sizes", value: "S to XXL, mixed in one order" },
      { label: "Care", value: "Wash inside out, cool cycle, do not iron on the print" },
    ],
  },
  "business-cards": {
    unitLabel: "card",
    defaultPrice: 1.5,
    turnaround: "Ready in 2 to 3 working days",
    summary: "{name} printed on thick, premium stock. Upload your own design or let our team set it up for you.",
    tiers: [
      { qty: 100, discount: 0 },
      { qty: 250, discount: 0.1 },
      { qty: 500, discount: 0.2 },
      { qty: 1000, discount: 0.3 },
    ],
    options: [
      {
        id: "sides",
        label: "Print sides",
        display: "pill",
        choices: [
          { id: "single", label: "Front only" },
          { id: "double", label: "Front and back", priceDelta: 0.3 },
        ],
      },
      {
        id: "size",
        label: "Size",
        display: "pill",
        choices: [
          { id: "standard", label: "Standard 85 × 55mm" },
          { id: "square", label: "Square 55 × 55mm", priceDelta: 0.2 },
        ],
      },
      {
        id: "design",
        label: "Design",
        display: "card",
        choices: [
          { id: "upload", label: "I have a print-ready design", detail: "Upload a PDF or image. We check every file before printing." },
          { id: "studio", label: "Design it for me", detail: "Our designer creates your card and sends a proof within one working day.", priceDelta: 0.5 },
        ],
      },
    ],
    highlights: [
      "Thick 350gsm board that feels substantial",
      "Sharp colour and crisp small text",
      "Free artwork check before printing",
      "Design help available from our studio",
    ],
    storyTitle: "First impressions that last",
    story: [
      { title: "A card people keep", body: "Heavy board and a clean finish make your details feel established. Pair with matching letterheads and envelopes for a complete look." },
      { title: "No design? No problem", body: "Choose ‘Design it for me’ and our team will create a card from your logo and details, then send you a proof to approve." },
    ],
    specs: [
      { label: "Paper", value: "350gsm board" },
      { label: "Standard size", value: "85 × 55mm" },
      { label: "File types", value: "PDF, PNG, JPG or AI" },
    ],
  },
  "digital-printing": {
    unitLabel: "copy",
    defaultPrice: 2.5,
    turnaround: "Ready in 2 to 3 working days",
    summary: "{name} printed in full colour on quality paper. Ideal for promotions, events, menus and announcements.",
    tiers: [
      { qty: 50, discount: 0 },
      { qty: 100, discount: 0.1 },
      { qty: 250, discount: 0.2 },
      { qty: 500, discount: 0.3 },
      { qty: 1000, discount: 0.4 },
    ],
    options: [
      {
        id: "paper",
        label: "Paper",
        display: "card",
        choices: [
          { id: "130", label: "130gsm silk", detail: "Light and economical. Good for handouts." },
          { id: "170", label: "170gsm silk", detail: "Sturdier feel, our most popular choice.", priceDelta: 0.4 },
          { id: "300", label: "300gsm card", detail: "Thick and premium. Great for menus and programmes.", priceDelta: 1.2 },
        ],
      },
      SIDES(0.8),
      {
        id: "finish",
        label: "Finish",
        display: "pill",
        choices: [
          { id: "matte", label: "Matte" },
          { id: "gloss", label: "Gloss" },
        ],
      },
    ],
    highlights: [
      "Full-colour print on both sides",
      "Choice of paper weights and finishes",
      "Free artwork check before printing",
      "Folding included on leaflets and brochures",
    ],
    storyTitle: "Get the word out",
    story: [
      { title: "For every occasion", body: "Shop launches, church programmes, funeral brochures, school events and menus. Tell us what it is for and we will suggest the right paper." },
      { title: "Bulk pricing", body: "The more you print, the less each copy costs. Price breaks apply automatically as you change the quantity." },
    ],
    specs: [
      { label: "Print", value: "Full colour, CMYK" },
      { label: "Bleed", value: "3mm on every edge" },
      { label: "File types", value: "PDF preferred, PNG or JPG accepted" },
    ],
  },
  "large-format": {
    unitLabel: "piece",
    defaultPrice: 350,
    turnaround: "Ready in 2 to 4 working days",
    summary: "{name} printed large in rich colour. Made for shopfronts, launches, conferences and outdoor events.",
    tiers: [
      { qty: 1, discount: 0 },
      { qty: 2, discount: 0.05 },
      { qty: 5, discount: 0.1 },
      { qty: 10, discount: 0.15 },
    ],
    /* banners and signs choose a real size (see the overrides); roll-ups and posters come in one size */
    options: [
      {
        id: "use",
        label: "Where will it go?",
        display: "card",
        choices: [
          { id: "indoor", label: "Indoor", detail: "Vivid colour for halls, offices and shop interiors." },
          { id: "outdoor", label: "Outdoor", detail: "Weatherproof material and UV-resistant inks.", priceDelta: 60 },
        ],
      },
    ],
    highlights: [
      "Rich colour that reads from a distance",
      "Indoor and weatherproof outdoor options",
      "Free artwork check and sizing advice",
      "Installation available in Accra on request",
    ],
    storyTitle: "Be seen from across the street",
    story: [
      { title: "Built for real conditions", body: "Outdoor options use heavy material and UV-resistant inks so colours hold up in the sun and rain." },
      { title: "We size it for you", body: "Not sure what size you need? Send us a photo of the space and we will recommend one." },
    ],
    specs: [
      { label: "Print", value: "Full colour, large-format inkjet" },
      { label: "Resolution", value: "Artwork at 100dpi at full size" },
      { label: "Finishing", value: "Eyelets, hems or stand included where needed" },
    ],
  },
  "mugs-gifts": {
    unitLabel: "piece",
    defaultPrice: 60,
    turnaround: "Ready in 2 to 3 working days",
    summary: "{name} personalised with a logo, photo or message. A thoughtful gift for clients, staff, weddings and birthdays.",
    tiers: [
      { qty: 1, discount: 0 },
      { qty: 6, discount: 0.05 },
      { qty: 12, discount: 0.1 },
      { qty: 24, discount: 0.15 },
      { qty: 50, discount: 0.2 },
    ],
    options: [
      {
        id: "colour",
        label: "Colour",
        display: "swatch",
        choices: [
          { id: "white", label: "White", hex: "#ffffff" },
          { id: "black", label: "Black", hex: "#111111" },
          { id: "sky", label: "Sky blue", hex: "#07aaf7" },
          { id: "orange", label: "Orange", hex: "#ff6600" },
        ],
      },
      {
        id: "print",
        label: "Print area",
        display: "card",
        choices: [
          { id: "one", label: "One side", detail: "Your design on the side facing out when held." },
          { id: "wrap", label: "Full wrap", detail: "Edge-to-edge design all the way round.", priceDelta: 10 },
        ],
      },
    ],
    highlights: [
      "Bright, lasting full-colour print",
      "Logo, photo or personal message",
      "Gift boxes available on request",
      "Free artwork check before printing",
    ],
    storyTitle: "Gifts they will actually use",
    story: [
      { title: "For every celebration", body: "Wedding souvenirs, birthday surprises, end-of-year staff gifts and client thank-yous." },
      { title: "Personalise each one", body: "Need a different name on every piece? Send us the list and we will print each one individually." },
    ],
    specs: [
      { label: "Print", value: "Full colour sublimation" },
      { label: "Care", value: "Hand wash recommended" },
    ],
  },
  promotional: {
    unitLabel: "piece",
    defaultPrice: 8,
    turnaround: "Ready in 4 to 6 working days",
    summary: "{name} printed with your logo. Giveaways people keep, perfect for launches, conferences and campaigns.",
    tiers: [
      { qty: 50, discount: 0 },
      { qty: 100, discount: 0.1 },
      { qty: 250, discount: 0.15 },
      { qty: 500, discount: 0.25 },
    ],
    options: [
      {
        id: "colour",
        label: "Item colour",
        display: "swatch",
        choices: [
          { id: "sky", label: "Sky blue", hex: "#07aaf7" },
          { id: "orange", label: "Orange", hex: "#ff6600" },
          { id: "black", label: "Black", hex: "#111111" },
          { id: "white", label: "White", hex: "#ffffff" },
        ],
      },
      {
        id: "print",
        label: "Logo print",
        display: "pill",
        choices: [
          { id: "one", label: "One colour" },
          { id: "full", label: "Full colour", priceDelta: 2 },
        ],
      },
    ],
    highlights: [
      "Your logo on every piece",
      "Bulk pricing from 50 pieces",
      "Free artwork check before printing",
      "Mix colours in one order",
    ],
    storyTitle: "Keep your brand in their hands",
    story: [
      { title: "Made for events", body: "Conferences, product launches, school events and campaigns. Order early for big events so everything is ready in time." },
    ],
    specs: [{ label: "Print", value: "Pad, screen or full-colour print depending on item" }],
  },
  stickers: {
    unitLabel: "sticker",
    defaultPrice: 1.2,
    turnaround: "Ready in 2 to 4 working days",
    summary: "{name} cut to shape and printed in full colour. Ideal for packaging, products, bottles and branding.",
    tiers: [
      { qty: 50, discount: 0 },
      { qty: 100, discount: 0.1 },
      { qty: 250, discount: 0.2 },
      { qty: 500, discount: 0.3 },
      { qty: 1000, discount: 0.4 },
    ],
    options: STICKER_OPTIONS,
    highlights: [
      "Cut to any shape",
      "Waterproof vinyl option",
      "Free artwork check before printing",
      "Easy-peel backing",
    ],
    storyTitle: "Finish your packaging properly",
    story: [
      { title: "Labels that look professional", body: "Product labels, seals and thank-you stickers make small brands look established on the shelf." },
    ],
    specs: [{ label: "Print", value: "Full colour" }],
  },
};

/* ---------- Banner and sign options ----------
   Sizes follow the standard vinyl banner sizes the client likes (as listed on Vistaprint), in inches,
   landscape way round; the page writes them in cm and inches and turns them round for "Vertical".
   Each size costs its area over the smallest size at a rate per square foot.
   TODO: placeholder prices: confirm the per-square-foot rates and extras with the client. */

/* sizes in inches, smallest first; rate in cedis per square foot */
function sizeGroup(sizes: [number, number][], rate: number): OptionGroup {
  const sqft = ([w, h]: [number, number]) => (w * h) / 144;
  const smallest = sqft(sizes[0]);
  return {
    id: "size",
    label: "Size",
    display: "select",
    required: true,
    choices: sizes.map(([w, h]) => {
      const extra = Math.round((sqft([w, h]) - smallest) * rate);
      return { id: `${w}x${h}`, label: sizeLabel({ w, h }), size: { w, h }, ...(extra > 0 ? { priceDelta: extra } : {}) };
    }),
  };
}

const ft = (w: number, h: number): [number, number] => [Math.round(w * 12), Math.round(h * 12)];

/* the 28 standard banner sizes in feet, width × height: 2 × 1 ft up to 30 × 8 ft */
const BANNER_SIZES: [number, number][] = [
  [2, 1], [3, 1.7], [4, 2.5], [6, 2.5], [8, 2.5], [10, 2.5], [12, 2.5], [4, 4], [6, 4], [8, 4], [10, 4], [12, 4], [16, 4], [20, 4],
  [25, 4], [30, 4], [10, 6], [12, 6], [15, 6], [20, 6], [25, 6], [30, 6], [10, 8], [12, 8], [15, 8], [20, 8], [25, 8], [30, 8],
].map(([w, h]) => ft(w, h));

const ORIENTATION: OptionGroup = {
  id: "orientation",
  label: "Orientation",
  display: "card",
  choices: [
    { id: "horizontal", label: "Horizontal" },
    { id: "vertical", label: "Vertical" },
  ],
};

const BANNER_FINISHING: OptionGroup[] = [
  {
    id: "sides",
    label: "Printed sides",
    display: "card",
    choices: [
      { id: "single", label: "Single-sided" },
      { id: "double", label: "Double-sided", recommended: true, priceFactor: 1.6 },
    ],
  },
  {
    id: "hanging",
    label: "Hanging option",
    display: "card",
    choices: [
      { id: "grommets", label: "Grommets", recommended: true },
      { id: "none", label: "No grommets" },
    ],
  },
  {
    id: "edges",
    label: "Reinforced edges",
    display: "card",
    choices: [
      { id: "reinforced", label: "Reinforced edges", recommended: true },
      { id: "none", label: "No reinforced edges" },
    ],
  },
];

const material = (choices: OptionGroup["choices"]): OptionGroup => ({ id: "material", label: "Material", display: "select", required: true, choices });

const BANNER_MATERIALS = material([
  { id: "indoor-13oz", label: "Indoor 13oz", detail: "Water and fade resistant. For halls, shops, churches and events indoors." },
  { id: "outdoor-15oz", label: "Outdoor 15oz", recommended: true, detail: "Weather, water and fade resistant. For storefronts and open-air events.", priceFactor: 1.15 },
  { id: "pvc-free-indoor", label: "PVC-free indoor 9oz", detail: "A lighter, phthalate-free material for indoor announcements and displays.", priceFactor: 1.05 },
  { id: "blockout-12oz", label: "Indoor light blockout 12oz", detail: "Blocks light, so it reads clearly in windows and backlit spaces.", priceFactor: 1.1 },
  { id: "heavy-duty-18oz", label: "Heavy-duty outdoor blockout 18oz", detail: "Our toughest banner, for year-round outdoor use.", priceFactor: 1.35 },
]);

const MESH_MATERIALS = material([
  { id: "mesh-9oz", label: "Mesh 9oz", recommended: true, detail: "Lets wind through, for fences, scaffolding and windy sites." },
  { id: "mesh-heavy-12oz", label: "Heavy-duty mesh 12oz", detail: "Thicker mesh for large banners that stay up for months.", priceFactor: 1.2 },
]);

const BANNER_SIZE_GROUP = sizeGroup(BANNER_SIZES, 18);

const bannerOptions = (materials: OptionGroup) => [ORIENTATION, BANNER_SIZE_GROUP, ...BANNER_FINISHING, materials];

/* boards and window graphics, 12 × 18 in up to 4 × 8 ft */
const BOARD_SIZES: [number, number][] = [[18, 12], [24, 18], [36, 24], [48, 36], [96, 48]];
/* shop signs, 3 × 2 ft up to 16 × 6 ft */
const SIGN_SIZES: [number, number][] = [[36, 24], [48, 24], [72, 36], [96, 48], [144, 48], [192, 72]];

const signOptions = (sizes: OptionGroup, materials: OptionGroup) => [ORIENTATION, sizes, materials];

const FOAM_BOARD_OPTIONS = signOptions(
  sizeGroup(BOARD_SIZES, 30),
  material([
    { id: "foam-5mm", label: "5mm foam board", recommended: true, detail: "Light and rigid, for indoor displays and easels." },
    { id: "foam-10mm", label: "10mm foam board", detail: "Thicker and stiffer, for bigger boards that must stay flat.", priceFactor: 1.4 },
  ]),
);

const WINDOW_OPTIONS = signOptions(
  sizeGroup(BOARD_SIZES, 25),
  material([
    { id: "white-vinyl", label: "White vinyl", recommended: true, detail: "Solid colour, seen from outside." },
    { id: "clear-vinyl", label: "Clear vinyl", detail: "The glass shows through around your design." },
    { id: "one-way", label: "One-way vision", detail: "Your design outside, a clear view from inside.", priceFactor: 1.3 },
    { id: "frosted", label: "Frosted vinyl", detail: "Etched-glass look for privacy and logos.", priceFactor: 1.2 },
  ]),
);

const SHOP_SIGN_OPTIONS = signOptions(
  sizeGroup(SIGN_SIZES, 60),
  material([
    { id: "acp", label: "Aluminium composite (ACP)", recommended: true, detail: "Rigid and weatherproof. The standard for shopfronts." },
    { id: "acrylic", label: "Acrylic", detail: "Glossy and premium, for reception walls and offices.", priceFactor: 1.5 },
    { id: "lightbox", label: "Lightbox (lit from behind)", detail: "Glows at night. Fitting quoted separately.", priceFactor: 2 },
  ]),
);

/* Typed-size pricing (products.custom_size; same values as drizzle/0006_custom_sizes.sql).
   TODO: placeholder rates, confirm with the client */
const cs = (unit: CustomSize["unit"], rate: number, minW: number, minH: number, maxW: number, maxH: number): CustomSize => ({
  unit, rate, minW, minH, maxW, maxH,
});
const BANNER_CUSTOM = cs("ft", 18, 2, 1, 30, 8);
const STICKER_CUSTOM = cs("cm", 0.011, 4, 4, 30, 30);
const POSTER_RATE = 0.016;
const FLYER_RATE = 0.006;

/* ---------- Custom posters (as on Vistaprint) ----------
   A sizes and the usual US poster sizes. The price is for A4; bigger sizes add their extra area
   at the poster rate. TODO: placeholder prices, confirm with the client. */
const POSTER_A4_CM2 = 21 * 29.7;
const posterExtra = (cm2: number) => {
  const extra = Math.round(Math.max(0, cm2 - POSTER_A4_CM2) * POSTER_RATE);
  return extra > 0 ? { priceDelta: extra } : {};
};
const A_SIZES: [string, number, number][] = [["A4", 29.7, 21], ["A3", 42, 29.7], ["A2", 59.4, 42], ["A1", 84.1, 59.4], ["A0", 118.9, 84.1]];
/* inches, landscape way round */
const POSTER_INCHES: [number, number][] = [[11, 8.5], [17, 11], [20, 16], [24, 18], [28, 22], [36, 24], [40, 28], [48, 36]];
const POSTER_SIZE_GROUP: OptionGroup = {
  id: "size",
  label: "Size",
  display: "select",
  required: true,
  choices: [
    ...A_SIZES.map(([name, w, h]) => ({ id: name.toLowerCase(), label: `${name} (${h} × ${w} cm)`, ...posterExtra(w * h) })),
    ...POSTER_INCHES.map(([w, h]) => ({ id: `${w}x${h}`, label: sizeLabel({ w, h }), size: { w, h }, ...posterExtra(w * h * 6.4516) })),
  ],
};
const POSTER_PAPERS = {
  ...material([
    { id: "semi-gloss", label: "Semi-gloss", recommended: true, detail: "A soft shine that makes colours pop. Our everyday poster paper." },
    { id: "semi-gloss-laminated", label: "Semi-gloss laminated", detail: "Sealed with a clear film against scuffs, spills and fingerprints.", priceFactor: 1.25 },
    { id: "premium-matte", label: "Premium matte", detail: "Thick, smooth and glare-free. Looks great under bright lights.", priceFactor: 1.15 },
    { id: "premium-glossy", label: "Premium glossy", detail: "Thick paper with a high shine for photos and bold artwork.", priceFactor: 1.15 },
    { id: "outdoor", label: "Outdoor", detail: "Waterproof and fade resistant for walls, gates and windows outside.", priceFactor: 1.3 },
    { id: "foam-board", label: "Foam board", detail: "Mounted on a light, rigid board that stands on an easel or hangs flat.", priceFactor: 1.8 },
    { id: "budget-glossy", label: "Budget glossy", detail: "A lighter glossy paper, best value for big runs of 100 or more.", priceFactor: 0.85 },
    { id: "budget-matte", label: "Budget matte", detail: "A lighter matte paper, best value for big runs of 100 or more.", priceFactor: 0.85 },
  ]),
  label: "Paper",
};

/* Item-specific details, keyed by "category/item" */
export const PRODUCT_OVERRIDES: Record<string, ProductOverride> = {
  "apparel/t-shirts": {
    name: "Custom cotton T-shirt",
    price: 85,
    badges: ["Bestseller", "Buy 10, get 2 free"],
    summary: "A soft, everyday cotton T-shirt printed with your design. Its unisex fit makes it a natural pick for team uniforms, church groups and events.",
    highlights: ["100% combed cotton, 160gsm", "Unisex regular fit", "Ribbed crew neck", "Double-stitched sleeves and hem", "Tear-away label"],
    storyTitle: "Put your design front and centre",
    story: [
      { title: "An easy win for events", body: "Dress up your next launch, outreach or party with a T-shirt that is soft, lightweight and a great canvas for your logo and message." },
      { title: "A unisex choice", body: "The relaxed unisex fit works for everyone on your team. Mix sizes freely in one order at the same price." },
      { title: "Help with your design", body: "Send us your logo or idea on WhatsApp. We will place it, check it prints well on your chosen colour and send a proof first." },
    ],
    specs: [
      { label: "Material", value: "100% combed cotton (Sport grey 90/10 cotton blend)" },
      { label: "Weight", value: "160gsm" },
      { label: "Fit", value: "Unisex regular" },
      { label: "Collar", value: "Ribbed crew neck" },
      { label: "Sleeve", value: "Short sleeve" },
      { label: "Sizes", value: "S to XXL" },
    ],
  },
  "apparel/polo-shirts": { price: 120 },
  "apparel/jackets": { price: 260 },
  "apparel/sweatshirts-hoodies": { price: 220 },
  "apparel/activewear": { price: 110 },
  "apparel/dress-shirts": { price: 180 },
  "apparel/tank-tops": { price: 75 },
  "apparel/pants-shorts": { price: 120 },
  "apparel/aprons": { price: 90 },
  "apparel/clothing-accessories": { price: 25 },
  "apparel/baseball-caps": { price: 70 },
  "apparel/trucker-caps": { price: 75 },
  "apparel/performance-caps": { price: 95 },
  "apparel/beanies": { price: 65 },
  "apparel/visors": { price: 60 },
  "apparel/tote-bags": { price: 45 },
  "apparel/drawstring-bags": { price: 35 },
  "apparel/backpacks": { price: 210 },
  "apparel/laptop-bags": { price: 240 },
  "apparel/travel-gym-bags": { price: 280 },
  "apparel/cooler-bags": { price: 150 },
  "business-cards/cards": {
    name: "Business cards",
    price: BUSINESS_CARD_BASE,
    badges: ["30% off this week"],
    options: [BUSINESS_CARD_TYPES, ...PRODUCT_TEMPLATES["business-cards"].options],
  },
  "business-cards/letterheads": { price: 3, unitLabel: "sheet" },
  "business-cards/envelopes": { price: 2.5, unitLabel: "envelope" },
  "business-cards/notepads": { price: 25, unitLabel: "pad", tiers: [{ qty: 1, discount: 0 }, { qty: 10, discount: 0.05 }, { qty: 25, discount: 0.1 }, { qty: 50, discount: 0.15 }] },
  "business-cards/receipt-books": { price: 45, unitLabel: "book", tiers: [{ qty: 1, discount: 0 }, { qty: 10, discount: 0.05 }, { qty: 25, discount: 0.1 }, { qty: 50, discount: 0.15 }] },
  "business-cards/id-cards": { price: 15, tiers: [{ qty: 1, discount: 0 }, { qty: 10, discount: 0.05 }, { qty: 25, discount: 0.1 }, { qty: 50, discount: 0.15 }] },
  "business-cards/calendars": { price: 40, unitLabel: "calendar", tiers: [{ qty: 1, discount: 0 }, { qty: 10, discount: 0.05 }, { qty: 25, discount: 0.1 }, { qty: 50, discount: 0.15 }] },
  "digital-printing/a4-flyers": { price: 3.5, customSize: cs("cm", FLYER_RATE, 29.7, 21, 42, 29.7) },
  "digital-printing/a5-flyers": { customSize: cs("cm", FLYER_RATE, 21, 14.8, 42, 29.7) },
  "digital-printing/a6-flyers": { price: 1.5, customSize: cs("cm", FLYER_RATE, 14.8, 10.5, 42, 29.7) },
  "digital-printing/folded-leaflets": { price: 4 },
  "digital-printing/tri-fold-brochures": { price: 4.5 },
  "digital-printing/booklets": { price: 18, unitLabel: "booklet" },
  "digital-printing/programmes": { price: 12, unitLabel: "programme" },
  "digital-printing/menus": { price: 15, unitLabel: "menu" },
  "large-format/roll-up": {
    price: 650,
    unitLabel: "banner",
    badges: ["40% off this week"],
    specs: [
      { label: "Size", value: "85 × 200 cm (33 × 79 in)" },
      { label: "Includes", value: "Aluminium stand and carry bag" },
      { label: "Print", value: "Full colour, large-format inkjet" },
    ],
  },
  /* banner and sign prices are for the smallest size; bigger sizes and materials add to it */
  "large-format/vinyl-banners": { price: 50, unitLabel: "banner", options: bannerOptions(BANNER_MATERIALS), customSize: BANNER_CUSTOM },
  "large-format/backdrop-banners": { price: 60, unitLabel: "banner", options: bannerOptions(BANNER_MATERIALS), customSize: BANNER_CUSTOM },
  "large-format/mesh-banners": { price: 60, unitLabel: "banner", options: bannerOptions(MESH_MATERIALS), customSize: BANNER_CUSTOM },
  "large-format/shop-signs": { price: 360, unitLabel: "sign", options: SHOP_SIGN_OPTIONS, customSize: cs("ft", 60, 3, 2, 16, 6) },
  "large-format/foam-boards": { price: 45, unitLabel: "board", options: FOAM_BOARD_OPTIONS, customSize: cs("ft", 30, 1.5, 1, 8, 4) },
  "large-format/window-graphics": { price: 40, options: WINDOW_OPTIONS, customSize: cs("ft", 25, 1.5, 1, 8, 4) },
  "large-format/a3-posters": { price: 25, customSize: cs("cm", POSTER_RATE, 42, 29.7, 150, 100) },
  "large-format/a2-posters": { price: 45, customSize: cs("cm", POSTER_RATE, 59.4, 42, 150, 100) },
  "large-format/a1-posters": { price: 80, customSize: cs("cm", POSTER_RATE, 84.1, 59.4, 150, 100) },
  "large-format/custom-posters": {
    price: 15,
    unitLabel: "poster",
    summary: "Posters printed in rich colour in any size from A4 to A0, on the paper that suits where they will hang.",
    options: [ORIENTATION, POSTER_SIZE_GROUP, POSTER_PAPERS],
    customSize: cs("cm", POSTER_RATE, 29.7, 21, 150, 100),
  },
  "mugs-gifts/magic-mugs": { price: 85 },
  "mugs-gifts/water-bottles": { price: 95 },
  "mugs-gifts/flasks": { price: 140 },
  "mugs-gifts/photo-frames": { price: 120 },
  "mugs-gifts/wall-calendars": { price: 70 },
  "mugs-gifts/souvenirs": { price: 25 },
  "promotional/lanyards": { price: 12 },
  "promotional/wristbands": { price: 6 },
  "promotional/umbrellas": { price: 120 },
  "promotional/notebooks": { price: 35 },
  "stickers/single": {
    name: "Custom single stickers",
    price: 1.5,
    badges: ["From 10 stickers"],
    summary:
      "Individual stickers, each cut out on its own and ready to hand over. Choose a shape, size and material, or send us your logo and we will cut it to its outline. Great for giveaways, events, packaging and selling.",
    tiers: [
      { qty: 10, discount: 0 },
      { qty: 25, discount: 0.05 },
      { qty: 50, discount: 0.1 },
      { qty: 100, discount: 0.2 },
      { qty: 250, discount: 0.3 },
      { qty: 500, discount: 0.4 },
      { qty: 1000, discount: 0.5 },
    ],
    options: STICKER_OPTIONS,
    highlights: [
      "Each sticker cut out individually",
      "9 shapes, or cut to your logo's outline",
      "Vinyl, paper, clear, foil and holographic",
      "Order from just 10 stickers",
      "Free artwork check and proof before printing",
    ],
    storyTitle: "Stickers people actually keep",
    story: [
      { title: "Hand them out anywhere", body: "Because every sticker is cut on its own, they are easy to drop into bags, tuck into orders or give away at events and church programmes." },
      { title: "Cut to your logo", body: "Choose the custom shape and send us your logo. We trace a clean cut line around it and send you a proof before anything is printed." },
      { title: "Start small", body: "Order 10 to test a design, then come back for hundreds. The more you order, the less each sticker costs." },
    ],
    specs: [
      { label: "Print", value: "Full colour, digital" },
      { label: "Cut", value: "Individually cut, standard shapes or your design's outline" },
      { label: "Backing", value: "Easy-peel" },
      { label: "Minimum order", value: "10 stickers" },
    ],
    customSize: STICKER_CUSTOM,
  },
  "stickers/sheets": { price: 12, unitLabel: "sheet" },
  "stickers/die-cut": { options: STICKER_OPTIONS.filter((o) => o.id !== "shape"), customSize: STICKER_CUSTOM },
  "stickers/round-stickers": { options: STICKER_OPTIONS.filter((o) => o.id !== "shape"), customSize: STICKER_CUSTOM },
  "stickers/roll-labels": { customSize: STICKER_CUSTOM },
  "stickers/product-labels": { customSize: STICKER_CUSTOM },
  "stickers/bottle-labels": { customSize: STICKER_CUSTOM },
};

/* ---------- Account ---------- */

/* Orders and designs for one sample customer. Sign in with this email to see the
   filled account pages; any other email shows the empty states. */
export const SAMPLE_ACCOUNT: SampleAccount = {
  email: "kofi.mensah@example.com",
  orders: [
    {
      id: "EMF-24117",
      placed: "2026-12-03",
      status: "printing",
      fulfilment: "delivery",
      where: "East Legon, Accra",
      due: "2026-12-08",
      delivery: 30,
      lines: [
        { name: "Custom cotton T-shirt", href: "/shop/apparel/t-shirts", art: "tee", color: "#111111", quantity: 40, unitLabel: "piece", details: "Black, mixed sizes, front and back", total: 3740 },
        { name: "Baseball caps", href: "/shop/apparel/baseball-caps", art: "cap", color: "#111111", quantity: 40, unitLabel: "piece", details: "Black, embroidered logo", total: 2280 },
      ],
    },
    {
      id: "EMF-24089",
      placed: "2026-11-27",
      status: "ready",
      fulfilment: "pickup",
      where: "EMFARSIS studio, Accra",
      due: "2026-12-04",
      delivery: 0,
      lines: [{ name: "Roll-up banners", href: "/shop/large-format/roll-up", art: "rollup", quantity: 2, unitLabel: "banner", details: "85 × 200cm, with carry bag", total: 900 }],
    },
    {
      id: "EMF-23951",
      placed: "2026-10-14",
      status: "completed",
      fulfilment: "delivery",
      where: "East Legon, Accra",
      delivery: 30,
      lines: [
        { name: "Gold foil business cards", href: "/shop/business-cards/cards?type=foil", art: "cards", quantity: 200, unitLabel: "card", details: "Front only, standard 85 × 55mm", total: 640 },
        { name: "A5 flyers", href: "/shop/digital-printing/a5-flyers", art: "flyers", quantity: 500, unitLabel: "flyer", details: "Double sided, 150gsm gloss", total: 750 },
      ],
    },
  ],
  designs: [
    { id: "d1", name: "Team Mensah tee, 2026", product: "Custom cotton T-shirt", href: "/shop/apparel/t-shirts", art: "tee", color: "#111111", updated: "2026-12-02", state: "approved" },
    { id: "d2", name: "Kofi Mensah business card", product: "Gold foil business cards", href: "/shop/business-cards/cards?type=foil", art: "cards", updated: "2026-10-12", state: "approved" },
    { id: "d3", name: "Grand opening roll-up", product: "Roll-up banners", href: "/shop/large-format/roll-up", art: "rollup", updated: "2026-11-26", state: "approved" },
    { id: "d4", name: "Christmas promo flyer", product: "A5 flyers", href: "/shop/digital-printing/a5-flyers", art: "flyers", updated: "2026-12-05", state: "draft" },
  ],
};

/* ---------- Admin ---------- */

export const ADMIN_NAV: AdminNavLink[] = [
  { label: "Dashboard", href: "/admin", icon: "dashboard" },
  { label: "Orders", href: "/admin/orders", icon: "orders" },
  { label: "Products", href: "/admin/products", icon: "products" },
  { label: "Categories", href: "/admin/categories", icon: "categories" },
  { label: "Variations", href: "/admin/variations", icon: "variations" },
  { label: "Products for sale", href: "/admin/ready-made", icon: "store" },
  { label: "Promotions", href: "/admin/promotions", icon: "promotions" },
  { label: "Home page", href: "/admin/home-page", icon: "home" },
  { label: "Training", href: "/admin/training", icon: "training" },
  { label: "Contact & social", href: "/admin/settings", icon: "settings" },
];

/* Products shown as unpublished drafts in the admin sample */
export const ADMIN_DRAFT_IDS = ["EMF-1008", "EMF-1105", "EMF-3203", "EMF-5203", "EMF-6005", "EMF-4201", "EMF-4202", "EMF-4203"];

/* Sample orders for the admin. Replace with orders saved at checkout. */
export const ADMIN_ORDERS: AdminOrder[] = [
  {
    id: "EMF-24131",
    placed: "2026-12-06T09:42:00Z",
    customer: { name: "Abena Sarpong", email: "abena.sarpong@example.com", phone: "024 555 0182" },
    lines: [
      { product: "Classic matte business cards", productId: "EMF-2001", art: "cards", quantity: 500, unitLabel: "card", options: [{ label: "Print sides", value: "Front and back" }, { label: "Design", value: "Design it for me" }], unitPrice: 2.3 },
    ],
    delivery: 30,
    fulfilment: "delivery",
    address: "Osu, Oxford Street, near the Koala supermarket, Accra",
    payment: { status: "paid", method: "Mobile money", reference: "MOMO-88213045" },
    status: "new",
    history: [{ status: "new", at: "2026-12-06T09:42:00Z", by: "Customer" }],
    customerNote: "Please use the blue from our logo file. Name is Sarpong & Daughters.",
  },
  {
    id: "EMF-24130",
    placed: "2026-12-06T08:15:00Z",
    customer: { name: "Kwame Boateng", email: "kwame.b@example.com", phone: "020 555 0144" },
    lines: [
      { product: "A5 flyers", productId: "EMF-3001", art: "flyers", quantity: 1000, unitLabel: "flyer", options: [{ label: "Paper", value: "170gsm silk" }, { label: "Finish", value: "Gloss" }], unitPrice: 1.4 },
    ],
    delivery: 0,
    fulfilment: "pickup",
    payment: { status: "pending", method: "Mobile money" },
    status: "new",
    history: [{ status: "new", at: "2026-12-06T08:15:00Z", by: "Customer" }],
  },
  {
    id: "EMF-24127",
    placed: "2026-12-05T16:03:00Z",
    customer: { name: "Grace Adjei", email: "grace.adjei@example.com", phone: "055 555 0107" },
    lines: [
      { product: "Mugs", productId: "EMF-5001", art: "mug", color: "#ffffff", quantity: 24, unitLabel: "piece", options: [{ label: "Colour", value: "White" }, { label: "Print area", value: "Full wrap" }], unitPrice: 59.5 },
    ],
    delivery: 30,
    fulfilment: "delivery",
    address: "Spintex Road, Coca-Cola roundabout, Accra",
    payment: { status: "paid", method: "Card", reference: "CARD-5521-0973" },
    status: "proof",
    history: [
      { status: "new", at: "2026-12-05T16:03:00Z", by: "Customer" },
      { status: "proof", at: "2026-12-05T18:20:00Z", by: "Esi (studio)", note: "Proof sent on WhatsApp, waiting for approval." },
    ],
  },
  {
    id: "EMF-24117",
    placed: "2026-12-03T11:30:00Z",
    customer: { name: "Kofi Mensah", email: "kofi.mensah@example.com", phone: "024 555 0119" },
    lines: [
      { product: "Custom cotton T-shirt", productId: "EMF-1001", art: "tee", color: "#111111", quantity: 40, unitLabel: "piece", options: [{ label: "Colour", value: "Black" }, { label: "Size", value: "Mixed" }, { label: "Print sides", value: "Front and back" }], unitPrice: 93.5 },
      { product: "Baseball caps", productId: "EMF-1101", art: "cap", color: "#111111", quantity: 40, unitLabel: "piece", options: [{ label: "Colour", value: "Black" }, { label: "Print method", value: "Embroidery" }], unitPrice: 57 },
    ],
    delivery: 30,
    fulfilment: "delivery",
    address: "East Legon, near the A&C Mall, Accra",
    payment: { status: "paid", method: "Mobile money", reference: "MOMO-88190277" },
    status: "printing",
    history: [
      { status: "new", at: "2026-12-03T11:30:00Z", by: "Customer" },
      { status: "proof", at: "2026-12-03T15:10:00Z", by: "Esi (studio)" },
      { status: "printing", at: "2026-12-04T09:05:00Z", by: "Esi (studio)", note: "Proof approved by customer." },
    ],
  },
  {
    id: "EMF-24112",
    placed: "2026-12-02T14:48:00Z",
    customer: { name: "Daniel Owusu", email: "d.owusu@example.com", phone: "027 555 0163" },
    lines: [
      { product: "Vinyl banners", productId: "EMF-4002", art: "banner", quantity: 1, unitLabel: "banner", options: [{ label: "Orientation", value: "Horizontal" }, { label: "Size", value: "244 × 122 cm (96 × 48 in)" }, { label: "Printed sides", value: "Single-sided" }, { label: "Hanging option", value: "Grommets" }, { label: "Reinforced edges", value: "Reinforced edges" }, { label: "Material", value: "Outdoor 15oz" }], unitPrice: 678.5 },
    ],
    delivery: 60,
    fulfilment: "delivery",
    address: "Adum, opposite the post office, Kumasi",
    payment: { status: "failed", method: "Card" },
    status: "new",
    history: [{ status: "new", at: "2026-12-02T14:48:00Z", by: "Customer", note: "Card payment declined by the bank." }],
  },
  {
    id: "EMF-24089",
    placed: "2026-11-27T10:12:00Z",
    customer: { name: "Kofi Mensah", email: "kofi.mensah@example.com", phone: "024 555 0119" },
    lines: [
      { product: "Roll-up banners", productId: "EMF-4001", art: "rollup", quantity: 2, unitLabel: "banner", options: [{ label: "Size", value: "85 × 200 cm (33 × 79 in)" }, { label: "Where will it go?", value: "Indoor" }], unitPrice: 450 },
    ],
    delivery: 0,
    fulfilment: "pickup",
    payment: { status: "paid", method: "Mobile money", reference: "MOMO-87950012" },
    status: "ready",
    history: [
      { status: "new", at: "2026-11-27T10:12:00Z", by: "Customer" },
      { status: "proof", at: "2026-11-27T13:00:00Z", by: "Esi (studio)" },
      { status: "printing", at: "2026-11-29T08:40:00Z", by: "Esi (studio)" },
      { status: "ready", at: "2026-12-04T15:30:00Z", by: "Yaw (front desk)", note: "Customer texted to collect." },
    ],
  },
  {
    id: "EMF-24071",
    placed: "2026-11-24T12:00:00Z",
    customer: { name: "Efua Asante", email: "efua.asante@example.com", phone: "050 555 0128" },
    lines: [
      { product: "Sticker sheets", productId: "EMF-7002", art: "stickers", quantity: 200, unitLabel: "sheet", options: [{ label: "Finish", value: "Gloss" }], unitPrice: 6 },
    ],
    delivery: 30,
    fulfilment: "delivery",
    address: "Tema Community 11, Accra",
    payment: { status: "refunded", method: "Card", reference: "CARD-4410-2281" },
    status: "cancelled",
    history: [
      { status: "new", at: "2026-11-24T12:00:00Z", by: "Customer" },
      { status: "cancelled", at: "2026-11-24T16:45:00Z", by: "Yaw (front desk)", note: "Customer ordered twice by mistake. Refunded in full." },
    ],
  },
  {
    id: "EMF-23951",
    placed: "2026-10-14T09:20:00Z",
    customer: { name: "Kofi Mensah", email: "kofi.mensah@example.com", phone: "024 555 0119" },
    lines: [
      { product: "Gold foil business cards", productId: "EMF-2004", art: "cards", quantity: 200, unitLabel: "card", options: [{ label: "Print sides", value: "Front only" }], unitPrice: 3.2 },
      { product: "A5 flyers", productId: "EMF-3001", art: "flyers", quantity: 500, unitLabel: "flyer", options: [{ label: "Paper", value: "130gsm silk" }, { label: "Finish", value: "Gloss" }], unitPrice: 1.5 },
    ],
    delivery: 30,
    fulfilment: "delivery",
    address: "East Legon, near the A&C Mall, Accra",
    payment: { status: "paid", method: "Mobile money", reference: "MOMO-85002417" },
    status: "completed",
    history: [
      { status: "new", at: "2026-10-14T09:20:00Z", by: "Customer" },
      { status: "proof", at: "2026-10-14T12:00:00Z", by: "Esi (studio)" },
      { status: "printing", at: "2026-10-15T08:30:00Z", by: "Esi (studio)" },
      { status: "ready", at: "2026-10-17T10:00:00Z", by: "Esi (studio)" },
      { status: "completed", at: "2026-10-17T14:20:00Z", by: "Yaw (front desk)", note: "Delivered and signed for." },
    ],
  },
];
