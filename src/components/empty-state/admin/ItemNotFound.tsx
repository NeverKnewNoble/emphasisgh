import Link from "next/link";
import PageHeader from "@/components/admin/PageHeader";
import type { ItemNotFoundProps } from "@/types/emptyState";
import { focus } from "@/utils/ui";

/* An admin item page opened for an item that has gone, e.g. deleted in another tab */
export default function ItemNotFound({ back, title, linkLabel }: ItemNotFoundProps) {
  return (
    <>
      <PageHeader back={back} title={title} />
      <p className="text-[16px] text-graphite">
        It may have been deleted.{" "}
        <Link href={back.href} className={`font-semibold text-cyan-ink underline ${focus}`}>
          {linkLabel ?? back.label}
        </Link>
      </p>
    </>
  );
}
