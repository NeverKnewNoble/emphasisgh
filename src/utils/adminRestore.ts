import type { AddBackArgs } from "@/types/adminRestore";

/*
  Undo for a deleted banner, deal or course: add it again with the same details and, where the
  list has an order, put it back in its old place. The copy is a new row with a new id, which is
  fine for content nothing else points at. (Products for sale are left out: carts and orders
  point at their id.)
*/
export async function addBack<T extends { id: string }, Input>({ writes, input, index, current }: AddBackArgs<T, Input>): Promise<T> {
  const saved = await writes.create.mutateAsync(input);
  if (writes.reorder && index >= 0) {
    const ids = (current() ?? []).map((x) => x.id).filter((id) => id !== saved.id);
    ids.splice(Math.min(index, ids.length), 0, saved.id);
    await writes.reorder.mutateAsync(ids);
  }
  return saved;
}
