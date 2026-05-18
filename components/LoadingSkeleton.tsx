/** Skeleton de carga mientras se obtiene la definición. */
export function LoadingSkeleton() {
  return (
    <div className="p-4 space-y-3" role="status" aria-label="Loading definition">
      <div className="h-3 bg-gray-200 dark:bg-gray-600 rounded animate-pulse w-1/3" />
      <div className="space-y-2">
        <div className="h-3 bg-gray-200 dark:bg-gray-600 rounded animate-pulse" />
        <div className="h-3 bg-gray-200 dark:bg-gray-600 rounded animate-pulse w-5/6" />
        <div className="h-3 bg-gray-200 dark:bg-gray-600 rounded animate-pulse w-4/6" />
      </div>
    </div>
  );
}
