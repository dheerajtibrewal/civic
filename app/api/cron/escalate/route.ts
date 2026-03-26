import { NextRequest, NextResponse } from 'next/server'
import { checkAndEscalate } from '@/lib/escalation'

/**
 * POST /api/cron/escalate
 * Vercel Cron endpoint for checking and escalating overdue issues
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
    console.log('🔔 Running escalation check...')
    const result = await checkAndEscalate()

    console.log(`✅ Escalation check completed: ${result.escalated_count} issues escalated`)

    if (result.errors.length > 0) {
      console.error('❌ Escalation errors:', result.errors)
    }

    return NextResponse.json({
      success: true,
      escalated_count: result.escalated_count,
      issues: result.issues,
      errors: result.errors,
    })
  } catch (error) {
    console.error('❌ Escalation cron failed:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to run escalation check',
      },
      { status: 500 }
    )
  }
}
