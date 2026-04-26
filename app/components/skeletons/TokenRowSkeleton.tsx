export default function TokenRowSkeleton() {
  return (
    <div
      className="flex items-center gap-4 px-4 py-3 rounded-lg"
      style={{ borderBottom: '1px solid #1e2230' }}
    >
      <div className="skeleton w-12 h-12 rounded-full shrink-0" />
      <div className="flex-1 flex flex-col gap-2 min-w-0">
        <div className="skeleton h-3 w-20 rounded" />
        <div className="skeleton h-2 w-32 rounded" />
      </div>
      <div className="hidden sm:flex flex-col items-end gap-2 shrink-0">
        <div className="skeleton h-3 w-16 rounded" />
        <div className="skeleton h-2 w-12 rounded" />
      </div>
      <div className="flex flex-col items-end gap-2 shrink-0">
        <div className="skeleton h-3 w-14 rounded" />
        <div className="skeleton h-2 w-16 rounded" />
      </div>
    </div>
  );
}

export function TokenListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="flex flex-col">
      {Array.from({ length: count }).map((_, i) => (
        <TokenRowSkeleton key={i} />
      ))}
    </div>
  );
}
