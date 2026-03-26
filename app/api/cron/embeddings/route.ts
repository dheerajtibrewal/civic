import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { generateEmbedding } from '@/lib/embeddings'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || ''

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY)

const MAX_ISSUES_PER_RUN = 50 // Stay within function timeout

/**
 * POST /api/cron/embeddings
 * Vercel Cron endpoint for generating embeddings for issues that don't have them
 * Requires CRON_SECRET header for authentication
 */
export async function POST(request: NextRequest) {
  // Verify CRON_SECRET header (Vercel cron authentication)
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    console.log('🔄 Running embedding generation batch job...')

    // Find issues where embedding IS NULL
    const { data: issues, error: fetchError } = await supabase
      .from('issues')
      .select('id, title, description')
      .is('embedding', null)
      .limit(MAX_ISSUES_PER_RUN)

    if (fetchError) throw fetchError

    if (!issues || issues.length === 0) {
      return NextResponse.json({
        success: true,
        processed_count: 0,
        message: 'No issues need embedding generation',
      })
    }

    console.log(`Found ${issues.length} issues without embeddings`)

    let processedCount = 0
    const errors: string[] = []

    // Process each issue
    for (const issue of issues) {
      try {
        // Generate embedding from title + description
        const textToEmbed = `${issue.title}. ${issue.description || ''}`
        const embedding = await generateEmbedding(textToEmbed)

        // Store embedding in database
        const { error: updateError } = await supabase
          .from('issues')
          .update({ embedding })
          .eq('id', issue.id)

        if (updateError) throw updateError

        processedCount++
        console.log(`✓ Generated embedding for issue ${issue.id}`)
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Unknown error'
        const msg = `Error processing issue ${issue.id}: ${errorMsg}`
        errors.push(msg)
        console.error(`❌ ${msg}`)
      }
    }

    console.log(`✅ Embedding batch completed: ${processedCount}/${issues.length} processed`)

    return NextResponse.json({
      success: true,
      total_processed: processedCount,
      total_attempted: issues.length,
      errors,
    })
  } catch (error) {
    console.error('❌ Embedding batch job failed:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to run embedding batch',
      },
      { status: 500 }
    )
  }
}
