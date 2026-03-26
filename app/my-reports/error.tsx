'use client'

import { useEffect } from 'react'
import { Button } from '@/app/components/ui'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('My Reports error:', error)
  }, [error])

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center px-4">
      <div className="text-center space-y-6 max-w-md">
        {/* Error icon */}
        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-full bg-error-container flex items-center justify-center">
            <span className="material-symbols-outlined text-3xl text-error">assignment_late</span>
          </div>
        </div>

        {/* Error message */}
        <div className="space-y-2">
          <h1 className="text-headline-lg font-bold text-on-surface">Failed to load your reports</h1>
          <p className="text-body-md text-on-surface-variant">
            {error?.message || 'Unable to load your submitted reports. Please try again.'}
          </p>
        </div>

        {/* Action buttons */}
        <div className="space-y-3 pt-4">
          <Button variant="primary" size="lg" onClick={() => reset()} className="w-full">
            Try again
          </Button>
          <Button
            variant="ghost"
            size="lg"
            onClick={() => (window.location.href = '/')}
            className="w-full"
          >
            Back home
          </Button>
        </div>
      </div>
    </div>
  )
}
