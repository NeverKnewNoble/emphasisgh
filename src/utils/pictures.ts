/* A picture chosen in an admin form but not saved yet: the fitted copy kept in the page */
export const isPendingPicture = (value: string | null | undefined): value is string =>
  typeof value === "string" && value.startsWith("data:");
