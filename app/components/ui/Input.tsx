import React, { ReactNode } from 'react'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  helperText?: string
  icon?: ReactNode
  variant?: 'default' | 'outlined'
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      helperText,
      icon,
      variant = 'default',
      className = '',
      disabled,
      ...props
    },
    ref
  ) => {
    const variantClasses = {
      default:
        'bg-surface-container-lowest border border-outline-variant/30 focus:border-primary/50 focus:ring-2 focus:ring-primary/20',
      outlined:
        'bg-transparent border-2 border-outline-variant focus:border-primary focus:ring-2 focus:ring-primary/20',
    }

    return (
      <div className="w-full">
        {label && (
          <label className="block text-label-lg text-on-surface font-semibold mb-2">
            {label}
            {props.required && <span className="text-error ml-1">*</span>}
          </label>
        )}
        <div className="relative">
          {icon && (
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            disabled={disabled}
            className={`
              w-full px-4 py-3 rounded-lg
              text-body-md text-on-surface
              placeholder:text-on-surface-variant
              transition-all duration-200
              disabled:opacity-50 disabled:cursor-not-allowed
              ${icon ? 'pl-12' : ''}
              ${error ? 'border-error focus:ring-error/20' : ''}
              ${variantClasses[variant]}
              ${className}
            `}
            {...props}
          />
        </div>
        {error && (
          <p className="text-body-sm text-error mt-2 font-medium">{error}</p>
        )}
        {helperText && !error && (
          <p className="text-body-sm text-on-surface-variant mt-2">{helperText}</p>
        )}
      </div>
    )
  }
)

Input.displayName = 'Input'
