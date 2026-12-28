"use client";

import { toast } from "sonner";
import { isApiError } from "@/services";
import type { NotifyErrorOptions, NotifyOptions, NotifyPromiseMessages } from "@/types/toast";

/*
  One place for every toast on the site (the <Toaster /> is in the root layout).
  Use these, not sonner directly, so wording and buttons stay consistent:

    notify.success("Added to cart", { description: "Business cards × 100", action: { label: "View cart", onClick } });
    notify.success("Removed from cart", { undo: () => add(line) });
    notify.error(err, { retry: () => save() });           // err: ApiError, Error or a string
    notify.promise(save(), { loading: "Saving…", success: "Changes saved" });
*/

/* A message a customer can read, from whatever was thrown */
export function errorText(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (typeof error === "string") return error;
  if (isApiError(error)) {
    if (error.code === "NETWORK" || error.status === 0) return "Can’t reach the server. Check your connection and try again.";
    if (error.status >= 500) return "Something went wrong on our side. Please try again.";
    return error.message || fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

function buttons({ action, undo }: NotifyOptions) {
  if (undo) return { action: { label: "Undo", onClick: undo } };
  if (action) return { action: { label: action.label, onClick: action.onClick } };
  return {};
}

function base(opts: NotifyOptions = {}) {
  return {
    id: opts.id,
    description: opts.description,
    duration: opts.duration ?? (opts.undo ? 6000 : undefined),
    ...buttons(opts),
  };
}

export const notify = {
  success: (title: string, opts?: NotifyOptions) => toast.success(title, base(opts)),
  info: (title: string, opts?: NotifyOptions) => toast.info(title, base(opts)),
  warning: (title: string, opts?: NotifyOptions) => toast.warning(title, base(opts)),
  loading: (title: string, opts?: NotifyOptions) => toast.loading(title, base(opts)),

  /* error: pass the caught error (or text); title defaults to its readable message */
  error: (error: unknown, opts: NotifyErrorOptions & { title?: string } = {}) => {
    const message = errorText(error);
    const { retry, title, ...rest } = opts;
    return toast.error(title ?? message, {
      ...base({ ...rest, action: retry ? { label: "Try again", onClick: retry } : rest.action }),
      description: title ? (rest.description ?? message) : rest.description,
      duration: rest.duration ?? 6000,
    });
  },

  /* loading → success / error on one toast. Returns the original promise so callers can still await it. */
  promise: <T>(promise: Promise<T>, m: NotifyPromiseMessages<T>): Promise<T> => {
    toast.promise(promise, {
      loading: m.loading,
      success: (value: T) => ({
        message: typeof m.success === "function" ? m.success(value) : m.success,
        description: m.description,
        action: m.action ? { label: m.action.label, onClick: m.action.onClick } : undefined,
      }),
      error: (err: unknown) => (typeof m.error === "function" ? m.error(err) : (m.error ?? errorText(err))),
    });
    return promise;
  },

  dismiss: (id?: string | number) => toast.dismiss(id),
};
