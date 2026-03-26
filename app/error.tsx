'use client'

import React from 'react'
import { Button } from './components/ui'

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center px-4">
      <div className="text-center space-y-6 max-w-md">
        {/* Error icon */}
        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-full bg-error-container flex items-center justify-center">
            <span className="text-3xl">⚠</span>
          </div>
        </div>

        {/* Error message */}
        <div className="space-y-2">
          <h1 className="text-headline-lg font-bold text-on-surface">Something went wrong</h1>
          <p className="text-body-md text-on-surface-variant">{error.message || 'An unexpected error occurred'}</p>
        </div>

        {/* Retry button */}
        <Button variant="primary" size="lg" onClick={() => reset()} className="w-full">
          Try again
        </Button>

        {/* Back home link */}
        <Button variant="ghost" size="lg" onClick={() => (window.location.href = '/')} className="w-full">
          Back home
        </Button>
      </div>
    </div>
  )
}
