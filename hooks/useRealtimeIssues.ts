'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { RealtimeChannel } from '@supabase/realtime-js'

interface Issue {
  [key: string]: any
}

export function useRealtimeIssues(filter?: { category_id?: number; ward_id?: number }) {
  const [issues, setIssues] = useState<Issue[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const client = createClient()
  let channel: RealtimeChannel | null = null

  useEffect(() => {
    const fetchIssues = async () => {
      try {
        let query = client.from('issues').select('*, profiles!submitted_by(display_name)')

        if (filter?.category_id) {
          query = query.eq('category_id', filter.category_id)
        }
        if (filter?.ward_id) {
          query = query.eq('ward_id', filter.ward_id)
        }

        const { data, error: fetchError } = await query.limit(20).order('created_at', { ascending: false })

        if (fetchError) {
          setError(fetchError.message)
        } else {
          setIssues(data || [])
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      } finally {
        setLoading(false)
      }
    }

    fetchIssues()

    // Subscribe to real-time changes
    const filterString = filter?.category_id
      ? `category_id=eq.${filter.category_id}`
      : filter?.ward_id
        ? `ward_id=eq.${filter.ward_id}`
        : ''

    channel = client
      .channel('issues-feed')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'issues',
          ...(filterString && { filter: filterString }),
        },
        (payload) => {
          // Add new issue to the top of the list
          setIssues((prev) => [payload.new as Issue, ...prev])
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'issues',
        },
        (payload) => {
          // Update existing issue
          setIssues((prev) =>
            prev.map((issue) =>
              issue.id === payload.new.id
                ? payload.new as Issue
                : issue
            )
          )
        }
      )
      .subscribe()

    return () => {
      if (channel) {
        client.removeChannel(channel)
      }
    }
  }, [client, filter?.category_id, filter?.ward_id])

  return { issues, loading, error }
}
