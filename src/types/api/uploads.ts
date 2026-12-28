import type { z } from "zod";
import type { UPLOAD_KINDS, uploadRequestInput } from "@/app/api/_lib/uploads";

export type UploadKind = (typeof UPLOAD_KINDS)[number];
export type UploadRequestInput = z.infer<typeof uploadRequestInput>;
