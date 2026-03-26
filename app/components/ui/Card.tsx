import React, { ReactNode } from 'react'

interface CardProps {
  variant?: 'default' | 'elevated' | 'filled' | 'bordered'
  padding?: 'sm' | 'md' | 'lg'
  children: ReactNode
  className?: string
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ variant = 'default', padding = 'md', children, className = '' }, ref) => {
    const variantClasses = {
      default: 'bg-surface-container-lowest shadow-sm border border-outline-variant/15',
      elevated: 'bg-surface-container-lowest shadow-lg',
      filled: 'bg-surface-container',
      bordered: 'bg-surface-container-lowest border-2 border-outline-variant/30',
    }

    const paddingClasses = {
      sm: 'p-4',
      md: 'p-6',
      lg: 'p-8',
    }

    return (
      <div
        ref={ref}
        className={`
          rounded-lg
          transition-all duration-200
          ${variantClasses[variant]}
          ${paddingClasses[padding]}
          ${className}
        `}
      >
        {children}
      </div>
    )
  }
)

Card.displayName = 'Card'
