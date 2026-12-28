import { adminPanel } from "@/utils/adminUi";
import { Bone } from "../Bone";

/* Placeholder for an ImagePicker panel: label, picture box, upload button, hint and fit choices */
export default function PicturePanelBones() {
  return (
    <div className={`${adminPanel} p-5`}>
      <Bone className="mb-2 h-4 w-24" />
      <div className="flex flex-wrap items-start gap-4">
        <Bone className="aspect-square w-40 shrink-0" />
        <div className="flex min-w-0 flex-1 basis-48 flex-col gap-2.5">
          <Bone className="h-10 w-36" />
          <Bone className="h-4 w-full" />
          <Bone className="h-9 w-44" />
        </div>
      </div>
    </div>
  );
}
