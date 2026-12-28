/* Shared class strings for admin forms */

export const adminInput =
  "h-11 w-full rounded-md border border-line bg-white px-3 text-[16px] outline-none transition-colors hover:border-graphite/50 focus:border-ink focus:ring-2 focus:ring-cyan/30 aria-invalid:border-[#c8102e]";

export const adminTextarea =
  "w-full rounded-md border border-line bg-white px-3 py-2.5 text-[16px] outline-none transition-colors hover:border-graphite/50 focus:border-ink focus:ring-2 focus:ring-cyan/30";

export const adminPanel = "rounded-md bg-white ring-1 ring-line";

export const adminLabel = "mb-1.5 block text-[15px] font-semibold";

export const adminIconButton =
  "grid size-9 place-items-center rounded-md text-graphite transition-colors hover:bg-paper hover:text-ink disabled:pointer-events-none disabled:opacity-30 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan";

export const adminError = "mt-1.5 text-[14px] font-semibold text-[#c8102e]";

/* moves one item in a list, for "move up / move down" buttons */
export function move<T>(list: T[], from: number, to: number) {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/* Replaces the item with the same id, or adds it at the end */
export const upsert = <T extends { id: string }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];
