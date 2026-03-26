import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const cookieStore = cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll: () => cookieStore.getAll(),
          setAll: (cookiesToSet) => {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          },
        },
      }
    )

    const { data: { session } } = await supabase.auth.getSession()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id
    const searchParams = request.nextUrl.searchParams
    const readFilter = searchParams.get('read') || 'all'
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
    const limit = Math.min(50, parseInt(searchParams.get('limit') || '10'))
    const offset = (page - 1) * limit

    let query = supabase.from('notifications').select('*', { count: 'exact' }).eq('user_id', userId)

    if (readFilter === 'unread') {
      query = query.eq('is_read', false)
    } else if (readFilter === 'read') {
      query = query.eq('is_read', true)
    }

    query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1)
    const { data: notifications, error, count } = await query

    if (error) throw error
    return NextResponse.json({
      data: notifications || [],
      pagination: { page, limit, total: count || 0, pages: Math.ceil((count || 0) / limit) },
    })
  } catch (error) {
    console.error('Notifications error:', error)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const cookieStore = cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll: () => cookieStore.getAll(),
          setAll: (cookiesToSet) => {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          },
        },
      }
    )

    const { data: { session } } = await supabase.auth.getSession()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id
    const body = await request.json()
    const { notification_ids, mark_all } = body

    let query = supabase.from('notifications').update({ is_read: true }).eq('user_id', userId)

    if (mark_all) {
      query = query.eq('is_read', false)
    } else if (notification_ids && notification_ids.length > 0) {
      query = query.in('id', notification_ids)
    } else {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    const { error } = await query
    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Mark read error:', error)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}
