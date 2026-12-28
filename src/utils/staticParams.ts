/*
  With Cache Components, generateStaticParams must return at least one entry, or the build
  fails. When the shop has nothing to list yet (no products or ready-made items), this returns
  one placeholder; the page finds no item for it and shows notFound(). Real items added later
  are rendered on first visit.
*/
export function atLeastOne<T extends Record<string, string>>(params: T[], placeholder: T): T[] {
  return params.length ? params : [placeholder];
}
