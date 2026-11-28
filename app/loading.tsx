import { Skeleton, SkeletonText } from "@/components/base/skeleton/skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" className="mx-auto w-full max-w-7xl space-y-8 px-6 py-10">
      <div className="space-y-3">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-5 w-3/4 max-w-2xl" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="space-y-4 rounded-3xl border border-border-button-default bg-background-primary-default p-5"
          >
            <Skeleton className="h-5 w-2/3" />
            <SkeletonText lines={3} />
          </div>
        ))}
      </div>
    </div>
  );
}
