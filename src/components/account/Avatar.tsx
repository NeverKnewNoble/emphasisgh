"use client";

import { useState } from "react";
import type { AvatarProps } from "@/types/account";
import { initials } from "@/utils/session";

/*
  The signed-in person's picture: their profile photo (our Blob store or Google's) cropped to a
  circle, or their initials. A plain <img>, since Google picture hosts aren't in images.remotePatterns
  and the photos are already small. Decorative: the name is always shown or read out next to it.
*/
export default function Avatar({ name, image, className }: AvatarProps) {
  const [failed, setFailed] = useState<string | null>(null);
  const showImage = image && failed !== image;

  return (
    <span aria-hidden className={`grid shrink-0 place-items-center overflow-hidden rounded-full font-bold text-white ${className}`}>
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt=""
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setFailed(image)}
          className="size-full object-cover"
        />
      ) : (
        initials(name)
      )}
    </span>
  );
}
