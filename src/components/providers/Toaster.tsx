"use client";

import { Toaster as Sonner } from "sonner";

/*
  The one toast stack for the shop, account and admin. Top right on computers, across the
  top on phones. Toasts pause while hovered, can be swiped away, expand when hovered, and
  have a close button. Colours per type (green success, red error, white text) are in
  globals.css under "Toasts". Call them through notify in utils/toast.ts.
*/
export default function Toaster() {
  return (
    <Sonner
      position="top-right"
      /* below the shop's sticky header (logo row + category bar) instead of on top of it */
      offset={{ top: 104, right: 20 }}
      mobileOffset={{ top: 72, left: 12, right: 12 }}
      visibleToasts={4}
      closeButton
      gap={10}
      containerAriaLabel="Notifications"
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "group/toast pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-lg border py-3.5 pr-10 pl-4 font-sans shadow-[0_18px_40px_-16px_rgba(17,17,17,0.35)] before:absolute before:inset-y-0 before:left-0 before:w-1",
          title: "text-[14px] font-semibold leading-snug",
          description: "mt-0.5 text-[13px] leading-snug",
          content: "flex min-w-0 flex-1 flex-col",
          icon: "mt-0.5 flex size-5 shrink-0 items-center justify-center [&>svg]:size-5",
          actionButton:
            "ml-auto shrink-0 self-center rounded-md px-3 py-1.5 text-[12px] font-semibold transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2",
          cancelButton:
            "shrink-0 self-center rounded-md border border-line px-3 py-1.5 text-[12px] font-semibold text-ink/80 hover:bg-paper",
          closeButton:
            "absolute top-2.5 right-2.5 flex size-6 items-center justify-center rounded-full transition-colors outline-none focus-visible:outline-2 [&>svg]:size-3.5",
        },
      }}
    />
  );
}
