import { Children, cloneElement, isValidElement } from "react";
import type { CarouselProps } from "@/types/carousel";

/* Copies of the items placed before and after the real ones, so the row never runs out.
   They are hidden from screen readers and skipped by the Tab key: the real items are the only ones announced. */
export function copies(children: CarouselProps["children"]) {
  return Children.map(children, (child) =>
    isValidElement<{ "aria-hidden"?: boolean; "data-copy"?: boolean }>(child)
      ? cloneElement(child, { "aria-hidden": true, "data-copy": true })
      : child,
  );
}
