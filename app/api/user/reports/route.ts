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
    const statusFilter = searchParams.get('status') || 'all'
    const sort = searchParams.get('sort') || 'recent'
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
    const limit = Math.min(50, parseInt(searchParams.get('limit') || '10'))
    const offset = (page - 1) * limit

    let query = supabase
      .from('reports')
      .select('id,title,description,address,created_at,issue_id,issues!inner(id,status,category_id,severity,upvote_count,report_count)', { count: 'exact' })
      .eq('user_id', userId)

    if (statusFilter !== 'all') {
      query = query.eq('issues.status', statusFilter)
    }

    if (sort === 'oldest') {
      query = query.order('created_at', { ascending: true })
    } else {
      query = query.order('created_at', { ascending: false })
    }

    query = query.range(offset, offset + limit - 1)
    const { data: reports, error, count } = await query

    if (error) throw error

    const formattedReports = (reports || []).map((r: any) => ({
      id: r.id,
      title: r.title,
      description: r.description,
      address: r.address,
      created_at: r.created_at,
      issue_id: r.issue_id,
      issue_status: r.issues?.status,
      issue_severity: r.issues?.severity,
      upvote_count: r.issues?.upvote_count || 0,
      report_count: r.issues?.report_count || 0,
    }))

    return NextResponse.json({
      data: formattedReports,
      pagination: { page, limit, total: count || 0, pages: Math.ceil((count || 0) / limit) },
    })
  } catch (error) {
    console.error('Reports error:', error)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}
