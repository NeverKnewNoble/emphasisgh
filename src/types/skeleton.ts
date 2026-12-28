import type { ReactNode } from "react";

/* One grey placeholder block */
export interface BoneProps {
  className?: string;
  /* "light" on white or paper backgrounds, "dark" on the dark header bands */
  tone?: "light" | "dark" | "white";
}

/* Wrapper for a whole loading screen: read out once as "label" */
export interface SkeletonProps {
  label: string;
  className?: string;
  children?: ReactNode;
}

export interface AdminLoadingProps {
  label: string;
}

/* Admin page title placeholder: optional back link above, optional button on the right */
/* Admin list skeletons: withHeader also draws the page title, for page Suspense fallbacks that replace the whole view */
export interface AdminListSkeletonProps {
  withHeader?: boolean;
}

export interface ProductEditorSkeletonProps {
  label?: string;
}

/* Admin panel heading placeholder; width is a Tailwind width class */
export interface PanelTitleSkeletonProps {
  width?: string;
}

/* Form label + input placeholder; tall for a textarea */
export interface FieldSkeletonProps {
  tall?: boolean;
}

/* one numbered step in the checkout placeholder */
export interface CheckoutStepBonesProps {
  /* how many label-and-input pairs to draw */
  fields: number;
}

/* Admin tiles page (home page slides, promotions, products for sale, training) */
export interface TileGridSkeletonProps {
  label: string;
  /* the tile picture shape, as TileGrid's mediaRatio, e.g. "16 / 7" */
  mediaRatio?: string;
  tiles?: number;
  /* placeholders between the page header and the tiles, e.g. the sale page settings */
  before?: ReactNode;
}

/* Admin page of one item: form panels plus a side column */
export interface ItemEditorSkeletonProps {
  label: string;
  /* "picture" for a picture panel beside the form, "fields" for a narrow column of settings */
  side?: "picture" | "fields";
  mainPanels?: number;
  sidePanels?: number;
}

export interface SettingsSkeletonProps {
  label: string;
}

/* Placeholder for the admin PageHeader: optional back link, title, description and buttons */
export interface AdminPageHeaderSkeletonProps {
  back?: boolean;
  description?: boolean;
  actions?: number;
}

/* Placeholder for one white admin panel of form fields */
export interface FieldPanelBonesProps {
  fields?: number;
  /* two fields per row from small screens up */
  columns?: 1 | 2;
  /* a line of help text under the panel heading */
  intro?: boolean;
  className?: string;
}
