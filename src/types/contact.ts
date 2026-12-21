export interface ContactMapProps {
  /* what Google Maps searches for */
  query: string;
  /* place name for the map's accessible title */
  label: string;
  /* size classes for the map frame */
  className?: string;
  /* edge to edge across the page: no border or rounded corners */
  bleed?: boolean;
}
