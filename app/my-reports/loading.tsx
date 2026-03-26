export default function Loading() {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center">
      <div className="space-y-8 w-full max-w-6xl px-4 py-20">
        {/* Header skeleton */}
        <div className="h-16 bg-surface-container-low rounded-lg animate-pulse" />

        {/* Profile + stats grid skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile card */}
          <div className="lg:col-span-2 h-48 bg-surface-container-low rounded-lg animate-pulse" />

          {/* Impact card */}
          <div className="h-48 bg-surface-container-low rounded-lg animate-pulse" />
        </div>

        {/* Stats grid skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-surface-container-low rounded-lg animate-pulse" />
          ))}
        </div>

        {/* Recent activity skeleton */}
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 bg-surface-container-low rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  )
}
