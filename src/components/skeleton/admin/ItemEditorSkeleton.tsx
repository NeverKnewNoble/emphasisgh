import type { ItemEditorSkeletonProps } from "@/types/skeleton";
import { Bone, Skeleton } from "../Bone";
import PageHeaderSkeleton from "./PageHeaderSkeleton";
import FieldPanelBones from "./FieldPanelBones";
import PicturePanelBones from "./PicturePanelBones";

/* Placeholder for the page of one admin item: back link and title, form panels, and a picture
   panel ("picture") or a narrow column of settings panels ("fields") beside them */
export default function ItemEditorSkeleton({ label, side = "picture", mainPanels = 1, sidePanels = 1 }: ItemEditorSkeletonProps) {
  return (
    <Skeleton label={label}>
      <PageHeaderSkeleton back description={false} />
      <div
        className={`grid gap-6 ${side === "picture" ? "xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]" : "xl:grid-cols-[minmax(0,1fr)_20rem]"}`}
      >
        <div className="flex flex-col gap-6">
          {Array.from({ length: mainPanels }, (_, i) => (
            <FieldPanelBones key={i} fields={i === 0 ? 6 : 2} />
          ))}
        </div>
        <div className="flex flex-col gap-6">
          {side === "picture" ? (
            <PicturePanelBones />
          ) : (
            Array.from({ length: sidePanels }, (_, i) => <FieldPanelBones key={i} fields={i === 0 ? 3 : 2} columns={1} />)
          )}
        </div>
      </div>
    </Skeleton>
  );
}
