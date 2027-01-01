"use client";

import Image from "next/image";
import { useState } from "react";
import type { ProductPictureProps } from "@/types/art";
import ProductArt from "./ProductArt";

/* A product's uploaded photo, filling its frame, or its drawing when there is no photo or the photo
   doesn't load. next/image also reports a photo that failed before the page became interactive. */
export default function ProductPicture({ src, kind, color, sizes, alt = "", artPadding = "p-[10%]", whole, eager }: ProductPictureProps) {
  const [failed, setFailed] = useState<string>();

  if (!src || src === failed) {
    return (
      <span className={`block h-full w-full ${artPadding}`}>
        <ProductArt kind={kind} color={color} />
      </span>
    );
  }
  return (
    <span className="relative block h-full w-full">
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        /* the large view shows the uploaded file itself; cards and thumbnails load a small copy */
        unoptimized={whole}
        loading={eager ? "eager" : "lazy"}
        onError={() => setFailed(src)}
        className={whole ? "object-contain" : "object-cover"}
      />
    </span>
  );
}
