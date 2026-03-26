export default function Loading() {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center">
      <div className="space-y-8 w-full max-w-4xl px-4 py-20">
        {/* Header skeleton */}
        <div className="h-16 bg-surface-container-low rounded-lg animate-pulse" />

        {/* Filters skeleton */}
        <div className="h-12 bg-surface-container-low rounded-lg animate-pulse" />

        {/* Issue cards skeleton */}
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-24 bg-surface-container-low rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  )
}
