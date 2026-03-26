'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { RealtimeChannel } from '@supabase/realtime-js'

interface Issue {
  [key: string]: any
}

export function useRealtimeIssue(issueId: string) {
  const [issue, setIssue] = useState<Issue | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const client = createClient()
  let channel: RealtimeChannel | null = null

  useEffect(() => {
    const fetchIssue = async () => {
      try {
        const { data, error: fetchError } = await client
          .from('issues')
          .select('*')
          .eq('id', issueId)
          .single()

        if (fetchError) {
          setError(fetchError.message)
        } else {
          setIssue(data)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      } finally {
        setLoading(false)
      }
    }

    fetchIssue()

    // Subscribe to real-time changes
    channel = client
      .channel(`issue:${issueId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'issues',
          filter: `id=eq.${issueId}`,
        },
        (payload) => {
          if (payload.eventType === 'UPDATE') {
            setIssue(payload.new)
          }
        }
      )
      .subscribe()

    return () => {
      if (channel) {
        client.removeChannel(channel)
      }
    }
  }, [issueId, client])

  return { issue, loading, error }
}
