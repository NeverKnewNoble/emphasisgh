/* Dashboard "Needs attention" panel when no open order is waiting on staff.
   A single line rather than the full EmptyState: it sits in a narrow side panel. */
export default function NothingNeedsAttention() {
  return <p className="px-5 py-6 text-[16px] text-graphite">Nothing waiting on you. New orders and payment problems will show up here.</p>;
}
