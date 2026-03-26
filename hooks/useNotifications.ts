'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from './useAuth'
import type { RealtimeChannel } from '@supabase/realtime-js'

interface Notification {
  id: string
  issue_id: string
  notification_type: string
  message: string
  is_read: boolean
  created_at: string
}

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()
  const client = createClient()
  let channel: RealtimeChannel | null = null

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }

    const fetchNotifications = async () => {
      try {
        const { data, error } = await client
          .from('notifications')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(10)

        if (error) {
          console.error('Failed to fetch notifications:', error)
        } else {
          setNotifications(data || [])
          const unread = data?.filter((n) => !n.is_read).length || 0
          setUnreadCount(unread)
        }
      } catch (err) {
        console.error('Notification fetch error:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchNotifications()

    // Subscribe to new notifications
    channel = client
      .channel(`notifications:${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const newNotification = payload.new as Notification
          setNotifications((prev) => [newNotification, ...prev])
          if (!newNotification.is_read) {
            setUnreadCount((prev) => prev + 1)
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const updated = payload.new as Notification
          setNotifications((prev) =>
            prev.map((n) => (n.id === updated.id ? updated : n))
          )
          // Update unread count
          if (!updated.is_read && payload.old.is_read) {
            setUnreadCount((prev) => prev + 1)
          } else if (updated.is_read && !payload.old.is_read) {
            setUnreadCount((prev) => Math.max(0, prev - 1))
          }
        }
      )
      .subscribe()

    return () => {
      if (channel) {
        client.removeChannel(channel)
      }
    }
  }, [user, client])

  const markAsRead = async (notificationId: string) => {
    try {
      await client
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId)
    } catch (err) {
      console.error('Failed to mark notification as read:', err)
    }
  }

  return { notifications, unreadCount, loading, markAsRead }
}
