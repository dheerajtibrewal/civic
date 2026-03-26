import Link from 'next/link'
import { Button } from './components/ui'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center px-4">
      <div className="text-center space-y-6 max-w-md">
        {/* 404 icon */}
        <div className="flex justify-center">
          <div className="text-7xl font-bold text-primary">404</div>
        </div>

        {/* Error message */}
        <div className="space-y-2">
          <h1 className="text-headline-lg font-bold text-on-surface">Page Not Found</h1>
          <p className="text-body-md text-on-surface-variant">
            The page you're looking for doesn't exist or has been removed.
          </p>
        </div>

        {/* Home button */}
        <Link href="/">
          <Button variant="primary" size="lg" className="w-full">
            Back to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  )
}
