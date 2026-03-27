'use client'

import { useState } from 'react'
import Link from 'next/link'

interface IssueCardProps {
  id: string
  title: string
  category: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  status: 'open' | 'in_progress' | 'resolved' | 'closed'
  location: string
  distance?: string
  reportCount: number
  upvoteCount: number
  timeAgo: string
  thumbnail?: string
  animated?: boolean
  hasUpvoted?: boolean
  isAnonymous?: boolean
  submitterName?: string
  onUpvote?: (id: string, upvote: boolean) => void
}

export function IssueCard({
  id,
  title,
  category,
  severity,
  status,
  location,
  distance,
  reportCount,
  upvoteCount,
  timeAgo,
  thumbnail,
  animated = false,
  hasUpvoted = false,
  isAnonymous = false,
  submitterName,
  onUpvote,
}: IssueCardProps) {
  const [isUpvoted, setIsUpvoted] = useState(hasUpvoted)
  const [localCount, setLocalCount] = useState(upvoteCount)

  const handleUpvote = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const next = !isUpvoted
    setIsUpvoted(next)
    setLocalCount((c) => (next ? c + 1 : c - 1))
    onUpvote?.(id, next)
  }

  const severityColors: Record<string, { bg: string; text: string; label: string }> = {
    low: { bg: 'bg-secondary-container', text: 'text-on-secondary-container', label: 'Low' },
    medium: { bg: 'bg-tertiary-fixed', text: 'text-on-tertiary-fixed', label: 'Medium' },
    high: { bg: 'bg-tertiary-container', text: 'text-on-tertiary-container', label: 'High' },
    critical: { bg: 'bg-error-container', text: 'text-on-error-container', label: 'Critical' },
  }

  const statusColors: Record<string, { bg: string; text: string; label: string }> = {
    open: { bg: 'bg-primary-fixed', text: 'text-on-primary-fixed', label: 'Open' },
    in_progress: { bg: 'bg-tertiary-container', text: 'text-on-tertiary-container', label: 'In Progress' },
    resolved: { bg: 'bg-secondary-container', text: 'text-on-secondary-container', label: 'Resolved' },
    closed: { bg: 'bg-surface-container-high', text: 'text-on-surface', label: 'Closed' },
  }

  const severityColor = severityColors[severity]
  const statusColor = statusColors[status]

  return (
    <Link
      href={`/tracking/${id}`}
      className={`block bg-surface-container-lowest rounded-xl p-4 md:p-6 shadow-sm hover:shadow-md transition-all border border-outline-variant/20 group cursor-pointer overflow-hidden ${
        animated ? 'animate-in fade-in slide-in-from-bottom-2 duration-500' : ''
      }`}
    >
      <div className="flex gap-3 md:gap-4 min-w-0">
        {/* Thumbnail */}
        {thumbnail && (
          <div className="hidden md:block w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 bg-surface-container">
            <img
              src={thumbnail}
              alt={title}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
            />
          </div>
        )}

        {/* Content */}
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-lg font-headline text-on-surface truncate group-hover:text-primary transition-colors">
            {title}
          </h3>

          <div className="flex flex-wrap gap-2 mt-2 mb-3">
            <span className="px-2 py-1 bg-surface-container rounded text-xs font-semibold text-on-surface">
              {category}
            </span>
            <span className={`px-2 py-1 ${severityColor.bg} ${severityColor.text} rounded text-xs font-semibold`}>
              {severityColor.label}
            </span>
            <span className={`px-2 py-1 ${statusColor.bg} ${statusColor.text} rounded text-xs font-semibold flex items-center gap-1`}>
              <span className="material-symbols-outlined text-xs">circle</span>
              {statusColor.label}
            </span>
          </div>

          <div className="flex items-center gap-2 text-on-surface-variant text-xs mb-2">
            <span className="material-symbols-outlined text-sm">location_on</span>
            <span>{location}</span>
            {distance && <span className="text-primary font-semibold">{distance}</span>}
          </div>

          <div className="flex items-center gap-4 text-xs text-on-surface-variant">
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-sm">person</span>
              {isAnonymous ? (
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-xs">visibility_off</span>
                  Anonymous
                </span>
              ) : (
                submitterName ?? 'Community member'
              )}
            </span>
            <span>{timeAgo}</span>
          </div>
        </div>

        {/* Upvote Button */}
        <div className="flex flex-col items-end justify-start flex-shrink-0">
          <button
            onClick={handleUpvote}
            className={`flex items-center gap-1 font-bold transition-all hover:scale-110 active:scale-95 ${
              isUpvoted ? 'text-error' : 'text-primary hover:text-error'
            }`}
            title={isUpvoted ? 'Remove upvote' : 'Upvote this issue'}
          >
            <span
              className="material-symbols-outlined text-sm"
              style={{ fontVariationSettings: isUpvoted ? "'FILL' 1" : "'FILL' 0" }}
            >
              favorite
            </span>
            <span className="text-sm">{localCount}</span>
          </button>
        </div>
      </div>
    </Link>
  )
}
