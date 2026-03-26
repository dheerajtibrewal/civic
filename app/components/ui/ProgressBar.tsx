import React from 'react'

interface ProgressBarProps {
  percentage: number
  size?: 'sm' | 'md' | 'lg'
  color?: string
  backgroundColor?: string
  showLabel?: boolean
  animated?: boolean
  className?: string
}

export const ProgressBar = React.forwardRef<HTMLDivElement, ProgressBarProps>(
  (
    {
      percentage,
      size = 'md',
      color = 'rgb(0, 51, 100)',
      backgroundColor = 'rgba(0, 51, 100, 0.1)',
      showLabel = false,
      animated = true,
      className = '',
    },
    ref
  ) => {
    const sizeClasses = {
      sm: 'h-1.5',
      md: 'h-2.5',
      lg: 'h-4',
    }

    const clampedPercentage = Math.min(100, Math.max(0, percentage))

    return (
      <div ref={ref} className={`w-full ${className}`}>
        <div
          className={`w-full rounded-full overflow-hidden ${sizeClasses[size]}`}
          style={{ backgroundColor }}
        >
          <div
            className={`h-full rounded-full transition-all duration-500 ease-out`}
            style={{
              width: `${clampedPercentage}%`,
              backgroundColor: color,
            }}
          />
        </div>
        {showLabel && (
          <p className="text-body-sm text-on-surface-variant mt-2 text-center">
            {clampedPercentage}%
          </p>
        )}
      </div>
    )
  }
)

ProgressBar.displayName = 'ProgressBar'
