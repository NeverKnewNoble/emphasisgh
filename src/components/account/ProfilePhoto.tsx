"use client";

import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { useUpdateProfile } from "@/hooks/useSession";
import { useUpload } from "@/hooks/useUpload";
import { isApiError } from "@/services";
import type { ProfilePhotoProps } from "@/types/account";
import { notify } from "@/utils/toast";
import { textLink } from "@/utils/ui";
import Avatar from "./Avatar";
import PhotoCropDialog from "./PhotoCropDialog";

/* Same rules as checkFile for "avatar_image" in src/app/api/_lib/uploads.ts */
const ACCEPT = ["image/jpeg", "image/png", "image/webp"];
const MAX_MB = 5;

/* The avatar at the top of the profile page, with Upload / Change photo and Remove */
export default function ProfilePhoto({ session }: ProfilePhotoProps) {
  const id = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  /* the button that opened the file picker, which gets focus back if the photo is cancelled */
  const opener = useRef<HTMLButtonElement>(null);
  const upload = useUpload("avatar_image");
  const save = useUpdateProfile();
  /* the chosen photo, while it is being lined up in the crop window */
  const [chosen, setChosen] = useState<File | null>(null);
  /* object URL of the photo being uploaded, shown straight away */
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState<"upload" | "remove" | null>(null);

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const pick = (file: File) => {
    if (!ACCEPT.includes(file.type)) {
      notify.error("Choose a JPEG, PNG or WebP picture.", { title: "That file can’t be a profile photo" });
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      notify.error(`Choose a picture under ${MAX_MB} MB.`, { title: "That photo is too big" });
      return;
    }
    setChosen(file);
  };

  const savePhoto = async (photo: File) => {
    setChosen(null);
    setPreview(URL.createObjectURL(photo));
    setBusy("upload");
    try {
      const { url } = await upload.upload(photo);
      await save.mutateAsync({ image: url });
      notify.success("Profile photo updated");
    } catch (err) {
      if (!(isApiError(err) && err.is("ABORTED"))) notify.error(err, { title: "Couldn’t update your photo" });
    } finally {
      setBusy(null);
      setPreview(null);
      upload.reset();
    }
  };

  const remove = async () => {
    setBusy("remove");
    try {
      await save.mutateAsync({ image: null });
      notify.success("Profile photo removed");
    } catch (err) {
      notify.error(err, { title: "Couldn’t remove your photo", retry: () => void remove() });
    } finally {
      setBusy(null);
    }
  };

  const openPicker = (e: MouseEvent<HTMLButtonElement>) => {
    opener.current = e.currentTarget;
    fileRef.current?.click();
  };

  const image = preview ?? session.image;
  const uploading = busy === "upload";

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        disabled={busy !== null}
        onClick={openPicker}
        aria-label={session.image ? "Change profile photo" : "Upload profile photo"}
        aria-describedby={`${id}-hint`}
        className="group relative cursor-pointer rounded-full outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan disabled:cursor-wait"
      >
        <Avatar name={session.name} image={image} className="size-18 bg-cyan text-[22px]" />
        {/* camera badge */}
        {!busy && (
          <span
            aria-hidden
            className="absolute -right-0.5 -bottom-0.5 grid size-7 place-items-center rounded-full border-2 border-white bg-ink text-white transition-colors group-hover:bg-ink-soft"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
          </span>
        )}
        {busy && (
          <span aria-hidden className="absolute inset-0 grid place-items-center rounded-full bg-ink/45">
            <span className="size-7 animate-spin rounded-full border-[3px] border-white/40 border-t-white motion-reduce:animate-none" />
          </span>
        )}
      </button>

      <input
        ref={fileRef}
        id={`${id}-file`}
        type="file"
        accept={ACCEPT.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          e.currentTarget.value = ""; // picking the same file again still fires change
          if (file) pick(file);
        }}
      />

      <div className="flex items-center gap-3 text-[13px]">
        <button type="button" disabled={busy !== null} onClick={openPicker} className={`cursor-pointer disabled:cursor-wait disabled:opacity-60 ${textLink}`}>
          {session.image ? "Change photo" : "Upload photo"}
        </button>
        {session.image && (
          <button type="button" disabled={busy !== null} onClick={() => void remove()} className={`cursor-pointer disabled:cursor-wait disabled:opacity-60 ${textLink}`}>
            {busy === "remove" ? "Removing…" : "Remove"}
          </button>
        )}
      </div>
      <p id={`${id}-hint`} role="status" className="text-[12px] text-graphite">
        {uploading ? `Uploading… ${Math.round(upload.progress)}%` : `JPEG, PNG or WebP, up to ${MAX_MB} MB`}
      </p>

      {chosen && (
        <PhotoCropDialog
          file={chosen}
          onDone={(photo) => void savePhoto(photo)}
          onCancel={() => {
            setChosen(null);
            opener.current?.focus();
          }}
        />
      )}
    </div>
  );
}
