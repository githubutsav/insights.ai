/**
 * Shimmer skeleton shown while streaming.
 */
function Bone({ className }) {
  return <div className={`skeleton rounded-xl ${className}`} />;
}

export default function DashboardSkeleton() {
  return (
    <div className="space-y-4 mt-4">
      {/* KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => <Bone key={i} className="h-20" />)}
      </div>
      {/* Summary bar */}
      <Bone className="h-8 w-5/12" />
      {/* Chart grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Bone className="h-64" />
        <Bone className="h-64" />
        <Bone className="h-64 md:col-span-2 lg:col-span-1" />
      </div>
    </div>
  );
}
