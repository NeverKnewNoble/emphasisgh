import type { SettingsSkeletonProps } from "@/types/skeleton";
import { adminPanel } from "@/utils/adminUi";
import { Bone, Skeleton } from "../Bone";
import PageHeaderSkeleton from "./PageHeaderSkeleton";
import FieldPanelBones from "./FieldPanelBones";

/* Placeholder for Contact & social: map panel with its preview, contact details, then social links */
export default function SettingsSkeleton({ label }: SettingsSkeletonProps) {
  return (
    <Skeleton label={label}>
      <PageHeaderSkeleton />
      <div className="flex flex-col gap-6">
        <div className={`${adminPanel} p-5`}>
          <Bone className="h-5 w-36" />
          <Bone className="mt-2 h-4 w-[min(40rem,100%)]" />
          <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <div className="flex flex-col gap-4">
              {[0, 1].map((i) => (
                <div key={i}>
                  <Bone className="mb-2 h-4 w-44" />
                  <Bone className="h-11" />
                </div>
              ))}
              <Bone className="h-4 w-52" />
            </div>
            <Bone className="aspect-[16/10]" />
          </div>
        </div>
        <FieldPanelBones fields={5} />
        <FieldPanelBones fields={6} intro />
      </div>
    </Skeleton>
  );
}
