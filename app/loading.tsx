'use client'

export default function Loading() {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center">
      <div className="space-y-8 w-full max-w-4xl px-4">
        {/* Header skeleton */}
        <div className="h-20 bg-surface-container-low rounded-lg animate-pulse" />

        {/* Hero skeleton */}
        <div className="h-64 bg-surface-container rounded-lg animate-pulse" />

        {/* Stats grid skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-surface-container-low rounded-lg animate-pulse" />
          ))}
        </div>

        {/* Content cards skeleton */}
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-surface-container-low rounded-lg animate-pulse" />
          ))}
        </div>
      </div>

      {/* Loading spinner */}
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .spinner {
          animation: spin 1s linear infinite;
        }
      `}</style>
    </div>
  )
}
