export default function Loading() {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center">
      <div className="space-y-8 w-full max-w-4xl px-4 py-20">
        {/* Header skeleton */}
        <div className="h-16 bg-surface-container-low rounded-lg animate-pulse" />

        {/* Map skeleton */}
        <div className="h-64 bg-surface-container-low rounded-lg animate-pulse" />

        {/* Content grid skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-surface-container-low rounded-lg animate-pulse" />
            ))}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {[1, 2].map((i) => (
              <div key={i} className="h-32 bg-surface-container-low rounded-lg animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
