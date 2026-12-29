import type { ReactNode } from "react";

export interface NavLink {
  label: string;
  href: string;
}

export interface SearchFormProps {
  className?: string;
  /* the phone and computer search boxes are both on the page, so each needs its own id */
  id?: string;
}

/* The photo of a category, shown in the drop-down panels */
export interface CategoryPicture {
  src: string;
  /* CSS object-position, to keep the product in frame when the photo is cropped */
  position?: string;
}

/* A category tile in the All Products panel */
export interface CategoryMenuTile {
  href: string;
  name: string;
  picture?: CategoryPicture;
}

/* A link in the category bar; categories with groups open a panel of their options,
   and All Products opens a panel of every category */
export interface CategoryMenuItem extends NavLink {
  slug?: string;
  picture?: CategoryPicture;
  groups?: { slug: string; name: string; items: { slug: string; name: string }[] }[];
  categories?: CategoryMenuTile[];
}

export interface CategoryLabelProps {
  text: string;
}

export interface CategoryPictureProps {
  picture: CategoryPicture;
  /* next/image sizes, for the width the photo is shown at */
  sizes: string;
  className?: string;
}

export interface CategoryMenuProps {
  items: CategoryMenuItem[];
}

/* the shop layout reads the menu (getMenu() in api/_lib/catalog) and hands it to the navbar */
export interface NavbarProps {
  menu: CategoryMenuItem[];
}

export interface FooterContactRowProps {
  label: string;
  icon: ReactNode;
  children: ReactNode;
}

/* the phone menu drawer gets the same menu as the desktop category bar */
export interface MobileMenuProps {
  items: CategoryMenuItem[];
}
