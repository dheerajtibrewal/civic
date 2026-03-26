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
    const { data: profile } = await supabase.from('profiles').select('*').eq('id', userId).single()
    const { count: totalReports } = await supabase
      .from('reports')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
    const { data: userIssues } = await supabase.from('issues').select('id,status').eq('created_by', userId)

    const resolvedCount = userIssues?.filter((i) => i.status === 'resolved').length || 0
    const activeCount = userIssues?.filter((i) => i.status !== 'resolved').length || 0

    return NextResponse.json({
      profile: {
        ...profile,
        stats: {
          total_reports: totalReports || 0,
          resolved_issues: resolvedCount,
          active_issues: activeCount,
          impact_score: profile?.impact_score || 0,
        },
      },
    })
  } catch (error) {
    console.error('Profile error:', error)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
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
    const { data } = await supabase
      .from('profiles')
      .update({ full_name: body.full_name, avatar_url: body.avatar_url, bio: body.bio, updated_at: new Date().toISOString() })
      .eq('id', userId)
      .select()
      .single()

    return NextResponse.json({ profile: data })
  } catch (error) {
    console.error('Profile update error:', error)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}
