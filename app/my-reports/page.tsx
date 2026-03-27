'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { BackButton } from '@/app/components/ui'
import { Navbar, Footer } from '@/app/components/shared'
import { createClient } from '@/lib/supabase/client'

interface Issue {
  id: string
  title: string
  status: string
  category_id: number
  ward_id: number | null
  created_at: string
  wards: { name: string } | null
}

interface Profile {
  display_name: string | null
  avatar_url: string | null
  bio: string | null
  reputation_score: number
  issues_created: number
  created_at: string
}

const CATEGORY_ICONS: Record<number, string> = {
  1: 'construction',
  2: 'delete_sweep',
  3: 'security',
  4: 'park',
  5: 'format_paint',
}

const STATUS_STYLES: Record<string, { border: string; iconBg: string; iconColor: string; badgeBg: string; badgeText: string; badgeLabel: string; badgeIcon: string }> = {
  resolved: {
    border: 'border-secondary',
    iconBg: 'bg-secondary-container/20',
    iconColor: 'text-secondary',
    badgeBg: 'bg-secondary-container',
    badgeText: 'text-on-secondary-container',
    badgeLabel: 'Resolved',
    badgeIcon: 'check_circle',
  },
  in_progress: {
    border: 'border-tertiary',
    iconBg: 'bg-tertiary-container/10',
    iconColor: 'text-tertiary',
    badgeBg: 'bg-tertiary-container',
    badgeText: 'text-on-tertiary-container',
    badgeLabel: 'In-Progress',
    badgeIcon: 'hourglass_empty',
  },
  open: {
    border: 'border-error',
    iconBg: 'bg-error-container/20',
    iconColor: 'text-error',
    badgeBg: 'bg-error-container',
    badgeText: 'text-on-error-container',
    badgeLabel: 'Filed',
    badgeIcon: 'priority_high',
  },
  closed: {
    border: 'border-secondary',
    iconBg: 'bg-secondary-container/20',
    iconColor: 'text-secondary',
    badgeBg: 'bg-secondary-container',
    badgeText: 'text-on-secondary-container',
    badgeLabel: 'Closed',
    badgeIcon: 'check_circle',
  },
}

function formatDate(dateStr: string) {
  const date = new Date(dateStr)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const days = Math.floor(hours / 24)
  if (hours < 24) return `Submitted ${hours} hour${hours !== 1 ? 's' : ''} ago`
  if (days < 7) return `Submitted ${days} day${days !== 1 ? 's' : ''} ago`
  return `Submitted ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
}

function formatMemberSince(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

const credentials = [
  { icon: 'campaign', label: 'Vox Populi', locked: false },
  { icon: 'diversity_3', label: 'Neighborly', locked: false },
  { icon: 'energy_savings_leaf', label: 'Eco-Watch', locked: false },
  { icon: 'construction', label: 'Fixer Upper', locked: true },
  { icon: 'policy', label: 'Ombudsman', locked: true },
  { icon: 'add', label: 'Locked', locked: true, isAdd: true },
]

export default function MyReportsPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [avatarError, setAvatarError] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [issues, setIssues] = useState<Issue[]>([])
  const [impactScore, setImpactScore] = useState(0)
  const [stats, setStats] = useState({ myReports: 0, activeIssues: 0, resolved: 0 })
  const [visibleActivities, setVisibleActivities] = useState<boolean[]>([])

  useEffect(() => {
    async function loadData() {
      const supabase = createClient()
      const { data: { session } } = await supabase.auth.getSession()

      if (!session) {
        router.push('/auth/login')
        return
      }

      setUser(session.user)

      // Fetch profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single()

      setProfile(profileData)

      // Fetch user's issues joined with ward names
      const { data: issuesData } = await supabase
        .from('issues')
        .select('id, title, status, category_id, ward_id, created_at, wards(name)')
        .eq('submitted_by', session.user.id)
        .order('created_at', { ascending: false })

      const userIssues: Issue[] = (issuesData || []).map((i: any) => ({
        ...i,
        wards: Array.isArray(i.wards) ? i.wards[0] ?? null : i.wards,
      }))
      setIssues(userIssues)
      setLoading(false)

      // Animate counts
      const total = userIssues.length
      const active = userIssues.filter(i => i.status === 'open' || i.status === 'in_progress').length
      const resolvedCount = userIssues.filter(i => i.status === 'resolved' || i.status === 'closed').length
      const scoreTarget = profileData?.reputation_score ?? 0

      let frame = 0
      const maxFrames = 80
      const interval = setInterval(() => {
        frame++
        const progress = frame / maxFrames
        setStats({
          myReports: Math.floor(progress * total),
          activeIssues: Math.floor(progress * active),
          resolved: Math.floor(progress * resolvedCount),
        })
        setImpactScore(Math.floor(progress * scoreTarget))
        if (frame >= maxFrames) {
          clearInterval(interval)
          setStats({ myReports: total, activeIssues: active, resolved: resolvedCount })
          setImpactScore(scoreTarget)
        }
      }, 20)

      return () => clearInterval(interval)
    }

    loadData()
  }, [router])

  // Stagger activity cards fade-in
  useEffect(() => {
    if (!loading && issues.length > 0) {
      const count = Math.min(issues.length, 3)
      setVisibleActivities(new Array(count).fill(false))
      const timings = [0, 150, 300]
      const timeouts = timings.slice(0, count).map((delay, idx) =>
        setTimeout(() => {
          setVisibleActivities(prev => {
            const next = [...prev]
            next[idx] = true
            return next
          })
        }, delay)
      )
      return () => timeouts.forEach(t => clearTimeout(t))
    }
  }, [loading, issues])

  const displayName = profile?.display_name
    || user?.user_metadata?.full_name
    || user?.user_metadata?.name
    || user?.email?.split('@')[0]
    || 'Citizen'

  const avatarUrl = user?.user_metadata?.avatar_url || profile?.avatar_url || null
  const memberSince = user?.created_at ? formatMemberSince(user.created_at) : ''
  const scoreMax = Math.max(impactScore, 100)
  const recentIssues = issues.slice(0, 3)

  if (loading) {
    return (
      <div className="page-wrapper min-h-screen bg-surface flex flex-col">
        <Navbar />
        <main className="pt-24 pb-20 px-4 md:px-8 max-w-7xl mx-auto flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-on-surface-variant font-medium">Loading your profile...</p>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="page-wrapper min-h-screen bg-surface flex flex-col">
      <Navbar />
      <main className="pt-24 pb-20 px-4 md:px-8 max-w-7xl mx-auto flex-1 w-full min-w-0 space-y-8">
        {/* Back Navigation */}
        <BackButton />

        {/* Hero Profile Section */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile Card */}
          <div className="lg:col-span-2 bg-surface-container-lowest rounded-xl p-8 flex flex-col md:flex-row items-center md:items-start gap-8 shadow-[0px_20px_40px_rgba(25,28,30,0.06)] relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full -mr-32 -mt-32"></div>
            <div className="relative w-32 h-32 flex-shrink-0">
              {avatarUrl && !avatarError ? (
                <img
                  className="w-full h-full object-cover rounded-full border-4 border-surface-container-low shadow-sm"
                  alt={displayName}
                  src={avatarUrl}
                  onError={() => setAvatarError(true)}
                />
              ) : (
                <div className="w-full h-full rounded-full border-4 border-surface-container-low shadow-sm bg-primary flex items-center justify-center">
                  <span className="text-4xl font-bold text-white">
                    {displayName.charAt(0).toUpperCase()}
                  </span>
                </div>
              )}
            </div>
            <div className="space-y-4 text-center md:text-left z-10">
              <div>
                <h1 className="text-4xl font-extrabold font-headline text-on-surface tracking-tight">{displayName}</h1>
                {memberSince && (
                  <p className="text-on-surface-variant font-medium">Active Contributor since {memberSince}</p>
                )}
              </div>
              <div className="flex flex-wrap justify-center md:justify-start gap-3">
                <span className="px-4 py-1.5 bg-secondary-container text-on-secondary-container rounded-full text-xs font-semibold tracking-wide flex items-center gap-2">
                  <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
                    verified
                  </span>
                  VERIFIED CITIZEN
                </span>
                {issues.length >= 5 && (
                  <span className="px-4 py-1.5 bg-tertiary-fixed text-on-tertiary-fixed rounded-full text-xs font-semibold tracking-wide flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm">military_tech</span>
                    COMMUNITY LEADER
                  </span>
                )}
              </div>
              {profile?.bio && (
                <p className="text-on-surface-variant text-sm max-w-md">
                  &ldquo;{profile.bio}&rdquo;
                </p>
              )}
              {!profile?.bio && (
                <p className="text-on-surface-variant text-sm max-w-md">
                  {user?.email}
                </p>
              )}
            </div>
          </div>

          {/* Impact Score Card */}
          <div className="bg-primary bg-gradient-to-br from-primary to-primary-container rounded-xl p-8 flex flex-col justify-between text-white shadow-[0px_20px_40px_rgba(25,28,30,0.06)]">
            <div className="flex justify-between items-start">
              <h2 className="text-xl font-bold font-headline tracking-tight">Impact Score</h2>
              <span className="material-symbols-outlined text-primary-fixed">insights</span>
            </div>
            <div className="flex items-center justify-center py-4">
              <div className="relative w-32 h-32 flex items-center justify-center">
                <svg className="absolute inset-0 w-full h-full -rotate-90">
                  <circle cx="60" cy="60" fill="transparent" r="54" stroke="rgba(255,255,255,0.1)" strokeWidth="8" />
                  <circle
                    cx="60"
                    cy="60"
                    fill="transparent"
                    r="54"
                    stroke="white"
                    strokeDasharray="339.29"
                    strokeDashoffset={scoreMax > 0 ? 339.29 * (1 - Math.min(impactScore / scoreMax, 1)) : 339.29}
                    strokeLinecap="round"
                    strokeWidth="8"
                    style={{ transition: 'stroke-dashoffset 0.3s ease-out' }}
                  />
                </svg>
                <span className="text-3xl font-extrabold font-headline">{impactScore}</span>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm font-medium">
                <span>Resolved Issues</span>
                <span>{stats.resolved}/{stats.myReports}</span>
              </div>
              <div className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-white rounded-full"
                  style={{
                    width: stats.myReports > 0 ? `${Math.round((stats.resolved / stats.myReports) * 100)}%` : '0%',
                    transition: 'width 0.5s ease-out',
                  }}
                />
              </div>
              <p className="text-xs text-white/70 pt-2 italic">
                {issues.length === 0
                  ? 'Start reporting issues to build your impact!'
                  : `You have reported ${issues.length} civic issue${issues.length !== 1 ? 's' : ''} in your community`}
              </p>
            </div>
          </div>
        </section>

        {/* Stats Grid */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-surface-container-low rounded-xl p-6 flex items-center gap-4 hover:shadow-md transition-all">
            <div className="w-12 h-12 rounded-lg bg-surface-container-lowest flex items-center justify-center text-primary">
              <span className="material-symbols-outlined">report</span>
            </div>
            <div>
              <p className="text-on-surface-variant text-xs font-bold uppercase tracking-wider">My Reports</p>
              <p className="text-2xl font-bold font-headline text-on-surface">{stats.myReports}</p>
            </div>
          </div>
          <div className="bg-surface-container-low rounded-xl p-6 flex items-center gap-4 hover:shadow-md transition-all">
            <div className="w-12 h-12 rounded-lg bg-surface-container-lowest flex items-center justify-center text-tertiary">
              <span className="material-symbols-outlined">pending_actions</span>
            </div>
            <div>
              <p className="text-on-surface-variant text-xs font-bold uppercase tracking-wider">Active Issues</p>
              <p className="text-2xl font-bold font-headline text-on-surface">{stats.activeIssues}</p>
            </div>
          </div>
          <div className="bg-surface-container-low rounded-xl p-6 flex items-center gap-4 hover:shadow-md transition-all">
            <div className="w-12 h-12 rounded-lg bg-surface-container-lowest flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined">task_alt</span>
            </div>
            <div>
              <p className="text-on-surface-variant text-xs font-bold uppercase tracking-wider">Resolved</p>
              <p className="text-2xl font-bold font-headline text-on-surface">{stats.resolved}</p>
            </div>
          </div>
        </section>

        {/* Recent Activity */}
        <section className="space-y-6">
          <div className="flex justify-between items-end px-2">
            <div>
              <h2 className="text-2xl font-bold font-headline text-on-surface tracking-tight">Recent Activity</h2>
              <p className="text-on-surface-variant text-sm">Track the progress of your submitted reports</p>
            </div>
            <button className="text-primary font-bold text-sm flex items-center gap-1 hover:underline">
              View Archive
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </div>

          {issues.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-xl p-12 text-center">
              <span className="material-symbols-outlined text-5xl text-on-surface-variant/40 mb-4 block">inbox</span>
              <h3 className="text-lg font-bold text-on-surface mb-2">No reports yet</h3>
              <p className="text-on-surface-variant text-sm mb-6">Start making a difference in your community</p>
              <Link
                href="/report"
                className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white font-bold text-sm rounded-lg hover:bg-primary/90 transition-colors"
              >
                <span className="material-symbols-outlined text-sm">add_circle</span>
                Report an Issue
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {recentIssues.map((issue, idx) => {
                const style = STATUS_STYLES[issue.status] ?? STATUS_STYLES.open
                const icon = CATEGORY_ICONS[issue.category_id] ?? 'report'
                const location = issue.wards?.name ?? 'Local Area'
                return (
                  <div
                    key={issue.id}
                    className={`bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6 hover:shadow-[0px_10px_30px_rgba(25,28,30,0.04)] transition-all border-l-4 ${style.border} ${
                      visibleActivities[idx] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                    }`}
                    style={{ transition: 'opacity 0.5s ease-out, transform 0.5s ease-out' }}
                  >
                    <div className="flex items-start gap-4">
                      <div className={`p-3 ${style.iconBg} ${style.iconColor} rounded-lg`}>
                        <span className="material-symbols-outlined">{icon}</span>
                      </div>
                      <div>
                        <h3 className="font-bold text-lg font-headline text-on-surface">{issue.title}</h3>
                        <div className="flex items-center gap-3 mt-1 flex-wrap">
                          <span className="text-xs font-medium text-on-surface-variant flex items-center gap-1">
                            <span className="material-symbols-outlined text-sm">calendar_today</span>
                            {formatDate(issue.created_at)}
                          </span>
                          <span className="text-xs font-medium text-on-surface-variant flex items-center gap-1">
                            <span className="material-symbols-outlined text-sm">location_on</span>
                            {location}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col md:flex-row items-center gap-6 w-full md:w-auto">
                      <span className={`px-3 py-1 ${style.badgeBg} ${style.badgeText} rounded-full text-xs font-bold flex items-center gap-1`}>
                        <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: issue.status === 'resolved' ? "'FILL' 1" : 'normal' }}>
                          {style.badgeIcon}
                        </span>
                        {style.badgeLabel}
                      </span>
                      <Link
                        href={`/tracking/${issue.id}`}
                        className="flex items-center gap-2 px-6 py-2 bg-surface-container-high text-on-surface font-bold text-sm rounded-lg hover:bg-surface-container-highest transition-colors w-full md:w-auto justify-center"
                      >
                        Track Timeline
                      </Link>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {/* Earned Credentials */}
        <section className="bg-surface-container-low rounded-xl p-8">
          <h2 className="text-xl font-bold font-headline text-on-surface mb-6 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>
              workspace_premium
            </span>
            Earned Credentials
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
            {credentials.map((cred, idx) => (
              <div
                key={idx}
                className={`flex flex-col items-center text-center space-y-2 transition-all hover:scale-105 ${
                  cred.locked ? 'opacity-40 grayscale' : 'opacity-100'
                }`}
              >
                {cred.isAdd ? (
                  <div className="w-16 h-16 rounded-full bg-surface-container-lowest border-2 border-dashed border-outline-variant flex items-center justify-center text-outline">
                    <span className="material-symbols-outlined text-2xl">add</span>
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded-full bg-surface-container-highest flex items-center justify-center text-primary shadow-inner">
                    <span className="material-symbols-outlined text-3xl">{cred.icon}</span>
                  </div>
                )}
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-tighter">{cred.label}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
