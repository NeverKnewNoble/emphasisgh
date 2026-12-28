/* The two collection writes an "Undo" after a delete needs (from useCollectionWrites) */
export type AddBackWrites<T, Input> = {
  create: { mutateAsync: (input: Input) => Promise<T> };
  /* left out for lists that can't be reordered (training) */
  reorder?: { mutateAsync: (ids: string[]) => Promise<void> };
};

export type AddBackArgs<T, Input> = {
  writes: AddBackWrites<T, Input>;
  /* the deleted item as an API body */
  input: Input;
  /* where it was in the list before the delete; -1 when unknown */
  index: number;
  /* the list as it is now (the admin list cache) */
  current: () => T[] | undefined;
};
