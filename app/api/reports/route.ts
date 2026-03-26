import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { reverseGeocode, detectWard } from '@/lib/geocoding'
import { detectDuplicate } from '@/lib/duplicate-detection'
import { generateEmbedding } from '@/lib/embeddings'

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
    const { title, description, category_id, severity, latitude, longitude, media_urls, is_anonymous } = body

    if (!title || !description || !category_id || !latitude || !longitude) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const { address } = await reverseGeocode(latitude, longitude)
    const ward_id = await detectWard(latitude, longitude)
    
    const duplicateResult = await detectDuplicate(
      { lat: latitude, lng: longitude },
      category_id,
      title,
      description
    )

    let issueId: string

    if (duplicateResult.isDuplicate && duplicateResult.existingIssueId) {
      issueId = duplicateResult.existingIssueId
      await supabase.from('reports').insert({
        issue_id: issueId,
        user_id: userId,
        title,
        description,
        latitude,
        longitude,
        address,
        is_anonymous: is_anonymous || false,
      })
    } else {
      const newIssueId = `issue-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
      let embedding: number[] | null = null
      try {
        embedding = await generateEmbedding(title + ' ' + description)
      } catch (e) {
        console.warn('Embedding failed:', e)
      }

      await supabase.from('issues').insert({
        id: newIssueId,
        title,
        description,
        category_id,
        severity: severity || 'medium',
        status: 'open',
        latitude,
        longitude,
        address,
        ward_id,
        embedding,
        report_count: 1,
        upvote_count: 0,
        impact_score: 1,
        created_by: userId,
        is_anonymous: is_anonymous || false,
      })

      await supabase.from('reports').insert({
        issue_id: newIssueId,
        user_id: userId,
        title,
        description,
        latitude,
        longitude,
        address,
        is_anonymous: is_anonymous || false,
      })

      await supabase.from('timeline_events').insert({
        issue_id: newIssueId,
        status: 'open',
        title: 'Issue Reported',
        description: 'Initial report',
        created_by: userId,
      })

      issueId = newIssueId
    }

    if (media_urls && media_urls.length > 0) {
      const mediaRecords = media_urls.map((url: string) => ({
        issue_id: issueId,
        url,
        media_type: url.endsWith('.mp4') ? 'video' : 'image',
      }))
      await supabase.from('media').insert(mediaRecords)
    }

    return NextResponse.json({ success: true, issue_id: issueId, tracking_url: `/tracking/${issueId}` })
  } catch (error) {
    console.error('Report error:', error)
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Failed' }, { status: 500 })
  }
}
