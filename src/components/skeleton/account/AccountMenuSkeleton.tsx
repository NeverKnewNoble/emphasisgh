import { Bone } from "../Bone";

/* Navbar account button while the session is unknown: same size as the real button so the bar doesn't jump.
   Not announced; the page below has its own loading label. */
export default function AccountMenuSkeleton() {
  return <Bone className="h-10.5 w-24 rounded-full sm:w-28" />;
}
