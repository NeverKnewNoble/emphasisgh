import { errorManager, isApiError } from "@/services";
import type { PromoDealInput, TrainingInput } from "@/types/services";
import type { PromoDeal, TrainingSession } from "@/types/site";

/* Admin content editors ↔ API bodies (docs/04 §5.7). Empty optional fields are sent as null,
   because on PATCH a field left out keeps its saved value and null clears it. */

export const toDealInput = (d: PromoDeal): PromoDealInput => ({
  name: d.name,
  href: d.href,
  art: d.art,
  color: d.color ?? null,
  image: d.image ?? null,
  was: d.was ?? null,
  now: d.now,
  offer: d.offer ?? null,
  unit: d.unit,
  active: d.active,
});

export const toCourseInput = (c: TrainingSession): TrainingInput => ({
  title: c.title,
  description: c.description,
  price: c.price,
  duration: c.duration,
  period: c.period,
  seats: c.seats ?? null,
  open: c.open,
});

/* A failed save: the message to show and the API's field errors keyed by input name
   ("sizes.0.label" also marks "sizes", so the section shows it) */
export function saveFailure(err: unknown) {
  const fields: Record<string, string> = {};
  if (isApiError(err))
    for (const [path, message] of Object.entries(err.fields)) {
      fields[path] = message;
      const top = path.split(".")[0];
      fields[top] ??= message;
    }
  return { message: errorManager.message(err), fields };
}

/* The record asked for is gone (deleted, or an old link) */
export const isNotFound = (err: unknown) => isApiError(err) && (err.status === 404 || err.is("NOT_FOUND"));
