import Image from "next/image";
import type { HeaderPhotoProps } from "@/types/site";

/* A photo filling a dark page header band, darkened on the text side so the white words stay readable.
   With fit "contain" the whole picture shows and the dark band fills the rest.
   Place it first inside a `relative isolate` band. */
const SHADES = {
  /* text on the left: dark there, letting the photo show on the right */
  side: "bg-ink/65 md:bg-transparent md:bg-linear-to-r md:from-ink/85 md:from-25% md:via-ink/50 md:to-ink/10",
  /* text across the middle: dark enough all over, lightest on the right */
  even: "bg-ink/65 md:bg-transparent md:bg-linear-to-r md:from-ink/80 md:from-30% md:via-ink/60 md:to-ink/25",
};

export default function HeaderPhoto({ photo, shade = "side", priority = true }: HeaderPhotoProps) {
  return (
    <>
      <Image
        src={photo.src}
        alt=""
        fill
        priority={priority}
        sizes="100vw"
        /* pictures the admin uploads live on the file store, outside the image optimiser */
        unoptimized={/^https?:/.test(photo.src)}
        className={`-z-20 ${photo.fit === "contain" ? "object-contain" : "object-cover"}`}
        style={photo.position ? { objectPosition: photo.position } : undefined}
      />
      <div
        aria-hidden
        className={`absolute inset-0 -z-10 ${SHADES[shade]}`}
      />
    </>
  );
}
