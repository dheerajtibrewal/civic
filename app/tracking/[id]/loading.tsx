export default function Loading() {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center">
      <div className="space-y-8 w-full max-w-6xl px-4 py-20">
        {/* Header skeleton */}
        <div className="h-12 bg-surface-container-low rounded-lg animate-pulse" />

        {/* Timer and progress skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-surface-container-low rounded-lg animate-pulse" />
          ))}
        </div>

        {/* Main content grid skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Map skeleton */}
            <div className="h-64 bg-surface-container-low rounded-lg animate-pulse" />

            {/* Issue details skeleton */}
            <div className="h-48 bg-surface-container-low rounded-lg animate-pulse" />

            {/* Timeline skeleton */}
            <div className="space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-20 bg-surface-container-low rounded-lg animate-pulse" />
              ))}
            </div>
          </div>

          {/* Sidebar skeleton */}
          <div className="space-y-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-surface-container-low rounded-lg animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
