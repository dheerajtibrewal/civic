import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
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
    const issueId = params.id

    const { data: issue, error: issueError } = await supabase
      .from('issues')
      .select('*')
      .eq('id', issueId)
      .single()

    if (issueError || !issue) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    const { data: timeline } = await supabase
      .from('timeline_events')
      .select('*')
      .eq('issue_id', issueId)
      .order('created_at', { ascending: true })

    const { data: media } = await supabase.from('media').select('*').eq('issue_id', issueId)
    const { count: reportCount } = await supabase
      .from('reports')
      .select('*', { count: 'exact', head: true })
      .eq('issue_id', issueId)

    let userHasUpvoted = false
    if (userId) {
      const { data: upvote } = await supabase
        .from('upvotes')
        .select('id')
        .eq('issue_id', issueId)
        .eq('user_id', userId)
        .single()
      userHasUpvoted = !!upvote
    }

    const { data: category } = await supabase
      .from('categories')
      .select('name')
      .eq('id', issue.category_id)
      .single()

    return NextResponse.json({
      issue: {
        ...issue,
        category_name: category?.name,
        timeline: timeline || [],
        media: media || [],
        report_count: reportCount || 0,
        user_has_upvoted: userHasUpvoted,
      },
    })
  } catch (error) {
    console.error('Issue detail error:', error)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}
