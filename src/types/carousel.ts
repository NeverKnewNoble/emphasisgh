import type { ReactNode } from "react";

export interface CarouselProps {
  labelledBy: string;
  /* plural noun for the arrow buttons, e.g. "finishes" → "Next finishes" */
  itemsLabel: string;
  /* vertical centre of the item images, so the arrows sit on them */
  arrowTop?: string;
  /* false when the carousel already sits inside a padded column */
  inset?: boolean;
  children: ReactNode;
}
