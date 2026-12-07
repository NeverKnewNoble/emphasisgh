/* Placeholder while the browser reads who is signed in */
export default function AccountSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-label={label}>
      <div className="h-10 w-64 max-w-full animate-pulse rounded-md bg-paper motion-reduce:animate-none" />
      <div className="mt-8 h-56 rounded-md bg-paper" />
      <div className="mt-5 h-40 rounded-md bg-paper" />
    </div>
  );
}
