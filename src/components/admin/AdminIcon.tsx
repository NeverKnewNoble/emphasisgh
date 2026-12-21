import type { AdminIcon as AdminIconName } from "@/types/admin";

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export default function AdminIcon({ icon }: { icon: AdminIconName }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" {...stroke} aria-hidden>
      {icon === "dashboard" && (
        <>
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </>
      )}
      {icon === "orders" && (
        <>
          <path d="M12 3 3 7.5v9L12 21l9-4.5v-9L12 3Z" />
          <path d="M3 7.5 12 12l9-4.5M12 12v9" />
        </>
      )}
      {icon === "products" && (
        <>
          <path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9-9-9Z" />
          <circle cx="8" cy="8" r="1.5" />
        </>
      )}
      {icon === "store" && (
        <>
          <path d="M4 9h16l-1.2 10.2a1 1 0 0 1-1 .8H6.2a1 1 0 0 1-1-.8L4 9Z" />
          <path d="M8.5 9V7a3.5 3.5 0 0 1 7 0v2" />
        </>
      )}
      {icon === "categories" && <path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6Z" />}
      {icon === "variations" && (
        <>
          <circle cx="7" cy="7" r="3" />
          <circle cx="17" cy="7" r="3" />
          <circle cx="7" cy="17" r="3" />
          <circle cx="17" cy="17" r="3" />
        </>
      )}
      {icon === "promotions" && (
        <>
          <path d="M20 12 12 20l-9-9V4h7l10 8Z" />
          <path d="m9 15 6-6" />
          <circle cx="9.5" cy="9.5" r="0.8" />
          <circle cx="14.5" cy="14.5" r="0.8" />
        </>
      )}
      {icon === "home" && (
        <>
          <rect x="3" y="4" width="18" height="12" rx="1.5" />
          <path d="m3 13 5-4 4 3 3-2 6 4M8 20h8" />
        </>
      )}
      {icon === "training" && (
        <>
          <path d="m2 9 10-5 10 5-10 5L2 9Z" />
          <path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6" />
        </>
      )}
      {icon === "settings" && (
        <>
          <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" />
          <circle cx="12" cy="9.5" r="2.5" />
        </>
      )}
    </svg>
  );
}
