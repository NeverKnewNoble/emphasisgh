import type { Category, ProductType } from "./catalog";
import type { Product } from "./product";

/* One link in a page's breadcrumb trail */
export interface Crumb {
  label: string;
  href: string;
}

export interface BreadcrumbProps {
  crumbs: Crumb[];
  /* the page itself, shown last without a link */
  current: string;
}

export interface CategorySidebarProps {
  cat: Pick<Category, "slug" | "name"> & { groups: Category["groups"] };
  /* the menu item (product type) being viewed, marked in the list */
  currentSlug?: string;
  /* true on the category page itself, where group links jump down the page */
  onCategoryPage?: boolean;
}

export interface ProductTypeViewProps {
  type: ProductType;
}

export interface ProductPageBodyProps {
  product: Product;
}

export type TypeProductPageParams = PageProps<"/shop/[category]/[item]/[product]">["params"];

export interface TypeProductContentProps {
  params: TypeProductPageParams;
}
