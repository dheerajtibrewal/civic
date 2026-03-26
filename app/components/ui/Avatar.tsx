import React, { ReactNode } from 'react'
import Image from 'next/image'

interface AvatarProps {
  src?: string
  alt?: string
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  badge?: ReactNode
  fallback?: string
  className?: string
}

export const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(
  ({ src, alt = 'Avatar', size = 'md', badge, fallback, className = '' }, ref) => {
    const sizeClasses = {
      xs: 'w-6 h-6 text-xs',
      sm: 'w-8 h-8 text-sm',
      md: 'w-12 h-12 text-base',
      lg: 'w-16 h-16 text-lg',
      xl: 'w-20 h-20 text-2xl',
    }

    const sizePixels = {
      xs: 24,
      sm: 32,
      md: 48,
      lg: 64,
      xl: 80,
    }

    return (
      <div ref={ref} className={`relative inline-flex items-center justify-center ${sizeClasses[size]} ${className}`}>
        {src ? (
          <Image
            src={src}
            alt={alt}
            width={sizePixels[size]}
            height={sizePixels[size]}
            className="w-full h-full object-cover rounded-full"
            priority
          />
        ) : (
          <div className="w-full h-full bg-primary-fixed text-on-primary-fixed rounded-full flex items-center justify-center font-bold">
            {fallback || alt.charAt(0).toUpperCase()}
          </div>
        )}

        {badge && (
          <div className="absolute bottom-0 right-0 rounded-full border-2 border-white">
            {badge}
          </div>
        )}
      </div>
    )
  }
)

Avatar.displayName = 'Avatar'
