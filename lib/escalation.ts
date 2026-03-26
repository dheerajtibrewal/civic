import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || ''

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY)

// Escalation levels and thresholds (in hours)
const ESCALATION_LEVELS = {
  LEVEL_1: { hours: 48, label: 'No acknowledgment', priority: 2 },
  LEVEL_2: { hours: 7 * 24, label: 'Acknowledged but not resolving', priority: 3 },
  LEVEL_3: { hours: 14 * 24, label: 'In progress too long', priority: 4 },
  LEVEL_4: { hours: 30 * 24, label: 'Overdue', priority: 5 },
}

export interface EscalationResult {
  escalated_count: number
  issues: Array<{
    issue_id: string
    title: string
    level: string
    priority: number
  }>
  errors: string[]
}

export async function checkAndEscalate(): Promise<EscalationResult> {
  const result: EscalationResult = {
    escalated_count: 0,
    issues: [],
    errors: [],
  }

  try {
    const now = new Date()

    // Fetch all open/in_progress issues
    const { data: issues, error } = await supabase
      .from('issues')
      .select('id, title, status, created_at, updated_at')
      .in('status', ['open', 'in_progress'])
      .order('created_at', { ascending: true })

    if (error) throw error
    if (!issues || issues.length === 0) return result

    for (const issue of issues) {
      let escalationLevel: keyof typeof ESCALATION_LEVELS | null = null
      let timeThreshold: Date | null = null

      // Level 1: reported > 48h, no acknowledgment
      if (issue.status === 'open') {
        timeThreshold = new Date(now.getTime() - ESCALATION_LEVELS.LEVEL_1.hours * 60 * 60 * 1000)
        if (new Date(issue.created_at) <= timeThreshold) {
          escalationLevel = 'LEVEL_1'
        }
      }

      // Level 2: acknowledged > 7 days, no resolution
      if (!escalationLevel && issue.status === 'in_progress') {
        timeThreshold = new Date(now.getTime() - ESCALATION_LEVELS.LEVEL_2.hours * 60 * 60 * 1000)
        if (new Date(issue.updated_at) <= timeThreshold) {
          escalationLevel = 'LEVEL_2'
        }
      }

      // Level 3: in_progress > 14 days
      if (!escalationLevel && issue.status === 'in_progress') {
        timeThreshold = new Date(now.getTime() - ESCALATION_LEVELS.LEVEL_3.hours * 60 * 60 * 1000)
        if (new Date(issue.created_at) <= timeThreshold) {
          escalationLevel = 'LEVEL_3'
        }
      }

      // Level 4: any status > 30 days
      if (!escalationLevel) {
        timeThreshold = new Date(now.getTime() - ESCALATION_LEVELS.LEVEL_4.hours * 60 * 60 * 1000)
        if (new Date(issue.created_at) <= timeThreshold) {
          escalationLevel = 'LEVEL_4'
        }
      }

      if (!escalationLevel) continue

      const level = ESCALATION_LEVELS[escalationLevel]

      try {
        // Create escalation record
        const { error: escalationError } = await supabase.from('escalations').insert({
          issue_id: issue.id,
          level: escalationLevel,
          reason: level.label,
          created_at: now.toISOString(),
        })

        if (escalationError) throw escalationError

        // Update issue priority
        const { error: updateError } = await supabase
          .from('issues')
          .update({ priority: level.priority })
          .eq('id', issue.id)

        if (updateError) throw updateError

        // Create timeline event
        const { error: timelineError } = await supabase.from('timeline_events').insert({
          issue_id: issue.id,
          status: 'escalated',
          description: `Issue escalated to ${escalationLevel}: ${level.label}`,
          created_at: now.toISOString(),
        })

        if (timelineError) throw timelineError

        // Create notification for admins
        const { data: adminUsers } = await supabase
          .from('profiles')
          .select('id')
          .eq('role', 'admin')
          .limit(100)

        if (adminUsers && adminUsers.length > 0) {
          const notifications = adminUsers.map((admin) => ({
            user_id: admin.id,
            type: 'escalation',
            message: `Issue "${issue.title}" escalated to ${escalationLevel}`,
            related_issue_id: issue.id,
            created_at: now.toISOString(),
            is_read: false,
          }))

          await supabase.from('notifications').insert(notifications)
        }

        result.escalated_count++
        result.issues.push({
          issue_id: issue.id,
          title: issue.title,
          level: escalationLevel,
          priority: level.priority,
        })
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Unknown error'
        result.errors.push(`Error escalating issue ${issue.id}: ${errorMsg}`)
      }
    }
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error'
    result.errors.push(`Escalation check failed: ${errorMsg}`)
  }

  return result
}
