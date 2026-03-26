import React from 'react'

interface ProgressRingProps {
  percentage: number
  size?: 'sm' | 'md' | 'lg'
  strokeWidth?: number
  color?: string
  backgroundColor?: string
  showLabel?: boolean
  label?: string
}

export const ProgressRing = React.forwardRef<SVGSVGElement, ProgressRingProps>(
  (
    {
      percentage,
      size = 'md',
      strokeWidth = 8,
      color = 'rgb(0, 51, 100)',
      backgroundColor = 'rgba(255, 255, 255, 0.1)',
      showLabel = true,
      label = `${percentage}%`,
    },
    ref
  ) => {
    const sizeMap = {
      sm: { dimension: 120, radius: 54, cx: 60, cy: 60 },
      md: { dimension: 160, radius: 70, cx: 80, cy: 80 },
      lg: { dimension: 200, radius: 90, cx: 100, cy: 100 },
    }

    const config = sizeMap[size]
    const circumference = 2 * Math.PI * config.radius
    const offset = circumference - (percentage / 100) * circumference

    return (
      <div className="flex items-center justify-center relative">
        <svg
          ref={ref}
          width={config.dimension}
          height={config.dimension}
          className="transform -rotate-90"
          viewBox={`0 0 ${config.dimension} ${config.dimension}`}
        >
          {/* Background circle */}
          <circle
            cx={config.cx}
            cy={config.cy}
            r={config.radius}
            fill="transparent"
            stroke={backgroundColor}
            strokeWidth={strokeWidth}
          />

          {/* Progress circle */}
          <circle
            cx={config.cx}
            cy={config.cy}
            r={config.radius}
            fill="transparent"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{
              transition: 'stroke-dashoffset 0.5s ease-in-out',
            }}
          />
        </svg>

        {showLabel && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className="text-2xl font-bold text-on-surface">{label}</div>
            </div>
          </div>
        )}
      </div>
    )
  }
)

ProgressRing.displayName = 'ProgressRing'
