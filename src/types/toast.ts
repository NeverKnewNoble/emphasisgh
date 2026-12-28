/* A button on a toast, e.g. "View cart" or "Retry" */
export type ToastAction = {
  label: string;
  onClick: () => void;
};

export type NotifyOptions = {
  /* second line under the title, e.g. the product name */
  description?: string;
  /* one button on the toast */
  action?: ToastAction;
  /* shorthand for an "Undo" button, shown for 6 seconds */
  undo?: () => void;
  /* reuse an id to replace a toast instead of stacking a new one (e.g. a loading toast) */
  id?: string | number;
  /* milliseconds; defaults to Sonner's 4s (6s with undo, 6s for errors) */
  duration?: number;
};

export type NotifyErrorOptions = NotifyOptions & {
  /* shorthand for a "Try again" button */
  retry?: () => void;
};

/* Messages for notify.promise: a loading toast that turns into success or error */
export type NotifyPromiseMessages<T> = {
  loading: string;
  success: string | ((value: T) => string);
  /* text, or a function of the error; defaults to the error's own message */
  error?: string | ((error: unknown) => string);
  description?: string;
  action?: ToastAction;
};
