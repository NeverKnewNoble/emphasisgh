"use client";

import Link from "next/link";
import type { AdminLoadErrorProps } from "@/types/admin";
import { errorManager, isApiError } from "@/services";
import { focus, ghostButton } from "@/utils/ui";
import PageHeader from "./PageHeader";

/* A read that failed: the server's message and a retry; a 404 shows "wasn't found" with a way back */
export function AdminLoadError({ error, onRetry, missing }: AdminLoadErrorProps) {
  if (missing && isApiError(error) && error.is("NOT_FOUND"))
    return (
      <>
        <PageHeader back={missing.back} title={`This ${missing.noun} wasn't found`} />
        <p className="text-[16px] text-graphite">
          It may have been deleted.{" "}
          <Link href={missing.back.href} className={`font-semibold text-cyan-ink underline ${focus}`}>
            {missing.back.label}
          </Link>
        </p>
      </>
    );
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-white px-5 py-4 text-[16px] ring-1 ring-[#c8102e]/40">
      <p className="font-semibold text-[#c8102e]">{errorManager.message(error)}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className={`${ghostButton} px-4 py-2 text-[15px]`}>
          Try again
        </button>
      )}
    </div>
  );
}
