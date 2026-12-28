import EmptyState from "./EmptyState";
import { CanvasArt } from "./illustrations";

/* The training page when no course is open */
export default function EmptyTraining() {
  return (
    <EmptyState
      as="h2"
      tone="paper"
      art={<CanvasArt />}
      title="No courses are open right now"
      body="Contact us to hear about the next one."
    />
  );
}
