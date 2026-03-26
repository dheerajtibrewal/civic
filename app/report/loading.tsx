export default function Loading() {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center">
      <div className="space-y-8 w-full max-w-4xl px-4">
        {/* Header skeleton */}
        <div className="h-16 bg-surface-container rounded-lg animate-pulse" />

        {/* Form skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left column */}
          <div className="space-y-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-20 bg-surface-container-low rounded-lg animate-pulse" />
            ))}
          </div>

          {/* Right sidebar */}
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
