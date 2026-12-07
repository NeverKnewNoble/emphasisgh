import { CATEGORIES } from "./sampleData";

export const getCategory = (slug: string) => CATEGORIES.find((c) => c.slug === slug);
