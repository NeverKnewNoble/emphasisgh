import type { AdminEmptyProps } from "@/types/emptyState";
import { primaryButton } from "@/utils/ui";
import EmptyState from "../EmptyState";
import { SwatchArt } from "../illustrations";

export default function EmptyAdminVariations({ onAdd }: AdminEmptyProps) {
  return (
    <EmptyState
      size="compact"
      as="h2"
      tone="orange"
      art={<SwatchArt />}
      title="No variations yet"
      body="Variations are the choices customers make, like size, paper, finish or colour. Set one up once and use it on many products."
      actions={
        onAdd && (
          <button type="button" onClick={onAdd} className={primaryButton}>
            Add a variation
          </button>
        )
      }
    />
  );
}
