import React, { ReactNode } from 'react'

interface BadgeProps {
  variant?: 'resolved' | 'in-progress' | 'urgent' | 'reported' | 'verified' | 'default'
  size?: 'sm' | 'md' | 'lg'
  children: ReactNode
  className?: string
  icon?: ReactNode
}

export const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ variant = 'default', size = 'md', children, className = '', icon }, ref) => {
    const variantClasses = {
      resolved: 'bg-secondary-container text-on-secondary-container',
      'in-progress': 'bg-tertiary-fixed text-on-tertiary-fixed',
      urgent: 'bg-error-container text-on-error-container',
      reported: 'bg-primary-fixed text-on-primary-fixed',
      verified: 'bg-secondary-fixed text-on-secondary-fixed',
      default: 'bg-surface-container text-on-surface',
    }

    const sizeClasses = {
      sm: 'px-2 py-1 text-label-sm',
      md: 'px-3 py-1.5 text-label-md',
      lg: 'px-4 py-2 text-label-lg',
    }

    return (
      <div
        ref={ref}
        className={`
          inline-flex items-center gap-2
          rounded-full font-semibold
          transition-all duration-200
          whitespace-nowrap
          ${variantClasses[variant]}
          ${sizeClasses[size]}
          ${className}
        `}
      >
        {icon && <span className="inline-flex">{icon}</span>}
        <span>{children}</span>
      </div>
    )
  }
)

Badge.displayName = 'Badge'
