import React, { ReactNode } from 'react'

interface TimelineItem {
  id: string
  title: string
  description?: string
  timestamp?: string
  status?: 'completed' | 'current' | 'pending'
  icon?: ReactNode
}

interface TimelineProps {
  items: TimelineItem[]
  variant?: 'vertical' | 'horizontal'
  className?: string
}

export const Timeline = React.forwardRef<HTMLDivElement, TimelineProps>(
  ({ items, variant = 'vertical', className = '' }, ref) => {
    const getStatusColor = (status?: string) => {
      switch (status) {
        case 'completed':
          return 'bg-primary'
        case 'current':
          return 'border-4 border-primary bg-white'
        case 'pending':
          return 'bg-surface-container'
        default:
          return 'bg-primary'
      }
    }

    return (
      <div
        ref={ref}
        className={`
          ${variant === 'vertical' ? 'flex flex-col' : 'flex flex-row'}
          ${className}
        `}
      >
        {items.map((item, index) => (
          <div
            key={item.id}
            className={`
              ${variant === 'vertical' ? 'flex flex-col' : 'flex flex-row'}
              ${index !== items.length - 1 ? (variant === 'vertical' ? 'pb-6' : 'pr-6') : ''}
            `}
          >
            <div className="flex items-start">
              {/* Timeline dot */}
              <div className="relative flex flex-col items-center mr-4">
                <div
                  className={`
                    w-6 h-6 rounded-full flex items-center justify-center
                    ${getStatusColor(item.status)}
                    z-10 flex-shrink-0 relative
                  `}
                >
                  {item.icon && (
                    <span className="text-white text-sm">{item.icon}</span>
                  )}
                </div>

                {/* Timeline connector */}
                {index !== items.length - 1 && variant === 'vertical' && (
                  <div className="absolute top-6 bottom-0 left-1/2 -translate-x-1/2 w-0.5 bg-surface-container" />
                )}
              </div>

              {/* Timeline content */}
              <div className="flex-1 pt-1">
                <h4 className="text-title-sm font-bold text-on-surface">
                  {item.title}
                </h4>
                {item.description && (
                  <p className="text-body-sm text-on-surface-variant mt-1">
                    {item.description}
                  </p>
                )}
                {item.timestamp && (
                  <p className="text-body-sm text-on-surface-variant mt-1 text-xs">
                    {item.timestamp}
                  </p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }
)

Timeline.displayName = 'Timeline'
