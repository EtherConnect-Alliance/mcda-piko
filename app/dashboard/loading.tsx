import { Skeleton, SkeletonText } from "@/components/base/skeleton/skeleton";

export default function DashboardLoading() {
  return (
    <div aria-busy="true" className="space-y-6">
      <div className="space-y-3">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-4 w-2/3 max-w-xl" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="space-y-4 rounded-3xl border border-border-button-default bg-background-primary-default p-5"
          >
            <Skeleton className="h-5 w-2/5" />
            <Skeleton className="h-8 w-1/3" />
            <SkeletonText lines={2} />
          </div>
        ))}
      </div>
      <div className="space-y-3 rounded-3xl border border-border-button-default bg-background-primary-default p-5">
        <Skeleton className="h-6 w-40" />
        <SkeletonText lines={5} />
      </div>
    </div>
  );
}
