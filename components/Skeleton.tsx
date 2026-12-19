/** Grey placeholder shapes shown while saved swings load from the phone. */
export function SkeletonPage({ tiles = false }: { tiles?: boolean }) {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="skeleton mb-3 h-9 w-2/3" />
      <div className="skeleton mb-6 h-4 w-1/2" />
      {tiles ? (
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton aspect-[4/5] !rounded-3xl" />)}
        </div>
      ) : (
        <>
          <div className="skeleton mb-4 h-40 !rounded-3xl" />
          <div className="skeleton h-64 !rounded-3xl" />
        </>
      )}
    </div>
  );
}
