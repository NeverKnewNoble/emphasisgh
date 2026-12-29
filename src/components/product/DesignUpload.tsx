"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useUpload } from "@/hooks/useUpload";
import { errorManager, isApiError } from "@/services";
import type { DesignFileTileProps, DesignUploadProps, PickedFile } from "@/types/product";
import { fileSizeLabel } from "@/utils/format";
import { notify } from "@/utils/toast";
import { focus } from "@/utils/ui";

const MAX_FILES = 10;
const MAX_IMAGE_MB = 25;
const MAX_VIDEO_MB = 100;
const ACCEPT = "image/*,video/*,application/pdf,.ai,.eps,.psd,.cdr";

/* One picked file: uploads itself as soon as it is added (with a progress bar), can be
   cancelled or removed, and tells the form its upload id once it has finished. */
function DesignFileTile({ file: f, onUploaded, onRemove }: DesignFileTileProps) {
  const { upload, cancel, progress, isUploading } = useUpload("design_file");
  const done = !!f.uploadId;
  const failed = f.uploadError;
  const doneRef = useRef(done);
  doneRef.current = done;

  /* one toast per file, replaced in place: "Uploading…" → "Design uploaded" or the reason it failed */
  const toastId = `design-upload-${f.id}`;
  /* only the latest attempt may change the toast (a cancelled one settles later) */
  const attempt = useRef(0);

  /* again: clear the tile's error first (the toast's "Try again" holds an older render's file) */
  const start = (again = false) => {
    if (again || f.uploadError) onUploaded(f.id, {});
    const run = ++attempt.current;
    notify.loading(`Uploading ${f.file.name}…`, { id: toastId, description: "You can keep choosing options meanwhile." });
    upload(f.file).then(
      (r) => {
        onUploaded(f.id, { uploadId: r.id });
        if (run === attempt.current) notify.success("Design uploaded", { id: toastId, description: f.file.name });
      },
      (err) => {
        if (run !== attempt.current) return;
        // a cancelled upload (removed or unmounted) is not a failure
        if (isApiError(err) && err.is("ABORTED")) return void notify.dismiss(toastId);
        onUploaded(f.id, { uploadError: errorManager.message(err) });
        notify.error(err, { id: toastId, title: `${f.file.name} didn’t upload`, retry: () => start(true) });
      },
    );
  };

  /* removed or unmounted: stop the upload and drop its loading or error toast */
  const stop = () => {
    attempt.current++;
    cancel();
    notify.dismiss(toastId);
  };

  // start once; stop the upload if the file is removed or the page closes
  useEffect(() => {
    if (!f.uploadId && !f.uploadError) start();
    // a finished "Design uploaded" toast stays; a loading or failed one goes with the tile
    return () => {
      if (doneRef.current) cancel();
      else stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on arrival
  }, []);

  const kind = f.file.type.startsWith("video/") ? "video" : f.file.type.startsWith("image/") ? "image" : "file";
  return (
    <li className="animate-pop-in overflow-hidden rounded-md border border-line bg-white">
      <div className="relative aspect-square bg-paper">
        {kind === "image" && <img src={f.url} alt={`Preview of ${f.file.name}`} className="h-full w-full object-contain" />}
        {kind === "video" && (
          <video src={f.url} controls muted playsInline preload="metadata" className="h-full w-full bg-ink object-contain">
            <track kind="captions" />
          </video>
        )}
        {kind === "file" && (
          <span className="grid h-full place-items-center font-display text-[18px] font-bold text-graphite">
            {f.file.name.split(".").pop()?.toUpperCase()}
          </span>
        )}
        <button
          type="button"
          onClick={() => {
            stop();
            onRemove(f.id);
          }}
          aria-label={isUploading ? `Cancel and remove ${f.file.name}` : `Remove ${f.file.name}`}
          className={`absolute top-2 right-2 grid size-9 place-items-center rounded-full bg-white/95 text-ink shadow transition-colors hover:bg-ink hover:text-white ${focus}`}
        >
          <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        {!done && !failed && (
          <span
            role="progressbar"
            aria-label={`Uploading ${f.file.name}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
            className="absolute inset-x-0 bottom-0 h-1.5 bg-ink/10"
          >
            <span className="block h-full bg-cyan transition-[width]" style={{ width: `${Math.max(4, progress)}%` }} />
          </span>
        )}
      </div>
      <p className="truncate px-3 pt-2 text-[14px] font-semibold" title={f.file.name}>
        {f.file.name}
      </p>
      <p className="px-3 pb-2.5 text-[13px] text-graphite">
        {kind === "video" ? "Video" : kind === "image" ? "Picture" : "File"}, {fileSizeLabel(f.file.size)}
        {done ? ", uploaded" : failed ? "" : `, uploading ${Math.round(progress)}%`}
      </p>
      {failed && (
        <p role="alert" className="px-3 pb-2.5 text-[13px] font-semibold text-[#c8102e]">
          {failed}{" "}
          <button type="button" onClick={() => start(true)} className={`rounded-sm underline underline-offset-4 ${focus}`}>
            Try again
          </button>
        </p>
      )}
    </li>
  );
}

/* Pick or drop design files: photos, logos, videos, PDFs. Pictures and videos get a preview.
   Each file uploads straight away (POST /api/uploads, kind design_file); the ids go on the cart line. */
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

  // tiles report back after a while: always change the latest list
  const latest = useRef(files);
  latest.current = files;
  const onUploaded: DesignFileTileProps["onUploaded"] = (pickedId, result) =>
    onChange(latest.current.map((f) => (f.id === pickedId ? { ...f, uploadId: result.uploadId, uploadError: result.uploadError } : f)));
  const onRemove = (pickedId: string) => onChange(latest.current.filter((f) => f.id !== pickedId));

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
      <legend className="mb-1 text-[16px] font-semibold">{title}</legend>
      <p id={`${id}-hint`} className="mb-3 text-[14px] leading-relaxed text-graphite">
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
        <span className="text-[15px] font-semibold">
          <span className="text-cyan-ink underline underline-offset-4">Choose files</span> or drop them here
        </span>
        <span className="text-[14px] text-graphite">
          Photos, logos, videos or PDFs. Up to {MAX_FILES} files, {MAX_IMAGE_MB} MB each ({MAX_VIDEO_MB} MB for videos)
        </span>
      </button>

      <p id={`${id}-status`} role="status" className="empty:hidden mt-2 text-[14px] font-semibold text-orange">
        {error}
      </p>

      {files.length > 0 && (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {files.map((f) => (
            <DesignFileTile key={f.id} file={f} onUploaded={onUploaded} onRemove={onRemove} />
          ))}
        </ul>
      )}
    </fieldset>
  );
}
