"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { DesignUploadProps, PickedFile } from "@/types/product";
import { focus } from "@/utils/ui";

const MAX_FILES = 10;
const MAX_IMAGE_MB = 25;
const MAX_VIDEO_MB = 100;
const ACCEPT = "image/*,video/*,application/pdf,.ai,.eps,.psd,.cdr";

const sizeLabel = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

/* Pick or drop design files: photos, logos, videos, PDFs. Pictures and videos get a preview.
   Files stay in the browser until upload to the studio is connected. */
export default function DesignUpload({ files, onChange, title, hint }: DesignUploadProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // free previews when files are removed or the page closes
  const urls = useRef(new Set<string>());
  useEffect(() => {
    const live = new Set(files.map((f) => f.url));
    urls.current.forEach((u) => !live.has(u) && URL.revokeObjectURL(u));
    urls.current = live;
  }, [files]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const add = (list: FileList | null) => {
    if (!list?.length) return;
    const problems: string[] = [];
    const next: PickedFile[] = [];
    for (const file of Array.from(list)) {
      const isVideo = file.type.startsWith("video/");
      const limit = (isVideo ? MAX_VIDEO_MB : MAX_IMAGE_MB) * 1024 * 1024;
      if (files.length + next.length >= MAX_FILES) {
        problems.push(`You can add up to ${MAX_FILES} files.`);
        break;
      }
      if (file.size > limit) {
        problems.push(`${file.name} is over ${isVideo ? MAX_VIDEO_MB : MAX_IMAGE_MB} MB.`);
        continue;
      }
      next.push({ id: `${file.name}-${file.size}-${file.lastModified}`, file, url: URL.createObjectURL(file) });
    }
    setError(problems.length ? problems.join(" ") : null);
    if (next.length) onChange([...files, ...next.filter((n) => !files.some((f) => f.id === n.id))]);
  };

  return (
    <fieldset>
      <legend className="mb-1 text-[17px] font-semibold">{title}</legend>
      <p id={`${id}-hint`} className="mb-3 text-[15px] leading-relaxed text-graphite">
        {hint}
      </p>

      <input
        ref={input}
        id={`${id}-input`}
        type="file"
        multiple
        accept={ACCEPT}
        aria-describedby={`${id}-hint ${id}-status`}
        onChange={(e) => {
          add(e.target.files);
          e.target.value = "";
        }}
        className="sr-only"
      />
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          add(e.dataTransfer.files);
        }}
        className={`flex w-full flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed px-6 py-8 text-center transition-colors ${
          dragging ? "border-cyan bg-cyan/10" : "border-line bg-paper hover:border-ink/40"
        } ${focus}`}
      >
        <span aria-hidden className="grid size-12 place-items-center rounded-full bg-white text-ink shadow-sm">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
          </svg>
        </span>
        <span className="text-[16px] font-semibold">
          <span className="text-cyan-ink underline underline-offset-4">Choose files</span> or drop them here
        </span>
        <span className="text-[15px] text-graphite">
          Photos, logos, videos or PDFs. Up to {MAX_FILES} files, {MAX_IMAGE_MB} MB each ({MAX_VIDEO_MB} MB for videos)
        </span>
      </button>

      <p id={`${id}-status`} role="status" className="empty:hidden mt-2 text-[15px] font-semibold text-orange">
        {error}
      </p>

      {files.length > 0 && (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {files.map((f) => {
            const kind = f.file.type.startsWith("video/") ? "video" : f.file.type.startsWith("image/") ? "image" : "file";
            return (
              <li key={f.id} className="animate-pop-in overflow-hidden rounded-md border border-line bg-white">
                <div className="relative aspect-square bg-paper">
                  {kind === "image" && <img src={f.url} alt={`Preview of ${f.file.name}`} className="h-full w-full object-contain" />}
                  {kind === "video" && (
                    <video src={f.url} controls muted playsInline preload="metadata" className="h-full w-full bg-ink object-contain">
                      <track kind="captions" />
                    </video>
                  )}
                  {kind === "file" && (
                    <span className="grid h-full place-items-center font-display text-[19px] font-bold text-graphite">
                      {f.file.name.split(".").pop()?.toUpperCase()}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onChange(files.filter((x) => x.id !== f.id))}
                    aria-label={`Remove ${f.file.name}`}
                    className={`absolute top-2 right-2 grid size-9 place-items-center rounded-full bg-white/95 text-ink shadow transition-colors hover:bg-ink hover:text-white ${focus}`}
                  >
                    <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M6 6l12 12M18 6 6 18" />
                    </svg>
                  </button>
                </div>
                <p className="truncate px-3 pt-2 text-[15px] font-semibold" title={f.file.name}>
                  {f.file.name}
                </p>
                <p className="px-3 pb-2.5 text-[14px] text-graphite">
                  {kind === "video" ? "Video" : kind === "image" ? "Picture" : "File"}, {sizeLabel(f.file.size)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </fieldset>
  );
}
