export interface NavLink {
  label: string;
  href: string;
}

export interface FooterColumn {
  title: string;
  links: NavLink[];
}

export interface SearchFormProps {
  className?: string;
}

/* A link in the category bar; categories with groups open a panel of their options */
export interface CategoryMenuItem extends NavLink {
  slug?: string;
  groups?: { slug: string; name: string; items: { slug: string; name: string }[] }[];
}

export interface CategoryMenuProps {
  items: CategoryMenuItem[];
}
