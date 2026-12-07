import type { NoResultsProps } from "@/types/emptyState";
import { ghostButton } from "@/utils/ui";
import EmptyState from "../EmptyState";
import { SearchArt } from "../illustrations";

/* A filter or search that matches nothing */
export default function NoResults({ what, onClear }: NoResultsProps) {
  return (
    <EmptyState
      size="compact"
      as="h2"
      tone="paper"
      art={<SearchArt />}
      title={`No ${what} match`}
      body="Try a different search or clear the filters to see everything."
      actions={
        <button type="button" onClick={onClear} className={ghostButton}>
          Clear filters
        </button>
      }
    />
  );
}
