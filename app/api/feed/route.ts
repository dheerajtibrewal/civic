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
    const userId = session?.user?.id

    const searchParams = request.nextUrl.searchParams
    const category = searchParams.get('category') ? parseInt(searchParams.get('category')!) : null
    const severity = searchParams.get('severity')
    const sort = searchParams.get('sort') || 'recent'
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
    const limit = Math.min(50, parseInt(searchParams.get('limit') || '20'))
    const offset = (page - 1) * limit

    let query = supabase.from('issues').select(
      'id,title,description,severity,status,latitude,longitude,address,created_at,category_id,upvote_count,report_count,impact_score,categories!inner(name),media(url,media_type)',
      { count: 'exact' }
    )

    if (category) query = query.eq('category_id', category)
    if (severity) query = query.eq('severity', severity)

    if (sort === 'upvoted') {
      query = query.order('upvote_count', { ascending: false })
    } else if (sort === 'trending') {
      query = query.order('impact_score', { ascending: false })
    } else {
      query = query.order('created_at', { ascending: false })
    }

    query = query.range(offset, offset + limit - 1)
    const { data: issues, error, count } = await query

    if (error) throw error

    let userUpvotes: Record<string, boolean> = {}
    if (userId && issues && issues.length > 0) {
      const issueIds = issues.map((i: any) => i.id)
      const { data: upvotes } = await supabase
        .from('upvotes')
        .select('issue_id')
        .eq('user_id', userId)
        .in('issue_id', issueIds)
      userUpvotes = (upvotes || []).reduce((acc: any, u: any) => {
        acc[u.issue_id] = true
        return acc
      }, {})
    }

    const feedItems = (issues || []).map((issue: any) => ({
      id: issue.id,
      title: issue.title,
      description: issue.description,
      category: issue.categories?.name || 'Unknown',
      severity: issue.severity,
      status: issue.status,
      location: issue.address,
      latitude: issue.latitude,
      longitude: issue.longitude,
      upvote_count: issue.upvote_count,
      report_count: issue.report_count,
      created_at: issue.created_at,
      thumbnail: issue.media?.[0]?.url,
      user_has_upvoted: userUpvotes[issue.id] || false,
    }))

    return NextResponse.json({
      data: feedItems,
      pagination: { page, limit, total: count || 0, pages: Math.ceil((count || 0) / limit) },
    })
  } catch (error) {
    console.error('Feed error:', error)
    return NextResponse.json({ error: 'Failed to fetch feed' }, { status: 500 })
  }
}
