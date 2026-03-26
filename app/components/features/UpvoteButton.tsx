'use client'

import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'

interface UpvoteButtonProps {
  issueId: string
  initialCount: number
  initialUpvoted?: boolean
  onUpvoteChange?: (count: number, upvoted: boolean) => void
}

export function UpvoteButton({
  issueId,
  initialCount,
  initialUpvoted = false,
  onUpvoteChange,
}: UpvoteButtonProps) {
  const [count, setCount] = useState(initialCount)
  const [upvoted, setUpvoted] = useState(initialUpvoted)
  const [loading, setLoading] = useState(false)
  const [isScaling, setIsScaling] = useState(false)
  const { user } = useAuth()

  async function handleUpvote() {
    if (!user) {
      // Show login modal
      // TODO: implement login modal
      console.log('User not authenticated')
      return
    }

    setLoading(true)
    setIsScaling(true)
    setTimeout(() => setIsScaling(false), 300)

    try {
      const method = upvoted ? 'DELETE' : 'POST'
      const response = await fetch(`/api/issues/${issueId}/upvote`, {
        method,
        headers: { 'Content-Type': 'application/json' },
      })

      if (response.ok) {
        // Optimistic UI update
        const newUpvoted = !upvoted
        const newCount = newUpvoted ? count + 1 : count - 1
        setUpvoted(newUpvoted)
        setCount(newCount)
        onUpvoteChange?.(newCount, newUpvoted)
      } else {
        // Rollback on error
        console.error('Failed to update upvote')
      }
    } catch (error) {
      console.error('Upvote error:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleUpvote}
      disabled={loading}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 ${
        upvoted
          ? 'bg-primary/10 text-primary'
          : 'bg-surface-container hover:bg-surface-container-high text-on-surface'
      } ${isScaling ? 'scale-125' : 'scale-100'} disabled:opacity-50`}
    >
      <span
        className={`material-symbols-outlined transition-all ${
          upvoted ? 'text-primary' : 'text-on-surface'
        }`}
        style={{
          fontVariationSettings: upvoted ? "'FILL' 1" : "'FILL' 0",
          transitionProperty: 'color',
          transitionDuration: '200ms',
        }}
      >
        favorite
      </span>
      <span className="font-bold text-sm">{count}</span>
    </button>
  )
}
