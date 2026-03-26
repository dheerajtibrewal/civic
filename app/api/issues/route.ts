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

    const searchParams = request.nextUrl.searchParams
    const category = searchParams.get('category') ? parseInt(searchParams.get('category')!) : null
    const severity = searchParams.get('severity')
    const status = searchParams.get('status')
    const ward = searchParams.get('ward') ? parseInt(searchParams.get('ward')!) : null
    const sort = searchParams.get('sort') || 'recent'
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
    const limit = Math.min(100, parseInt(searchParams.get('limit') || '20'))
    const offset = (page - 1) * limit

    let query = supabase.from('issues').select('*', { count: 'exact' })

    if (category) query = query.eq('category_id', category)
    if (severity) query = query.eq('severity', severity)
    if (status) query = query.eq('status', status)
    if (ward) query = query.eq('ward_id', ward)

    if (sort === 'upvoted') {
      query = query.order('upvote_count', { ascending: false })
    } else if (sort === 'trending') {
      query = query.order('impact_score', { ascending: false })
    } else {
      query = query.order('created_at', { ascending: false })
    }

    query = query.range(offset, offset + limit - 1)
    const { data, error, count } = await query

    if (error) throw error
    return NextResponse.json({
      data: data || [],
      pagination: { page, limit, total: count || 0, pages: Math.ceil((count || 0) / limit) },
    })
  } catch (error) {
    console.error('Issues error:', error)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}
