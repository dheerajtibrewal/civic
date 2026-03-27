'use client'

export const dynamic = 'force-dynamic'

import { useState, useMemo } from 'react'
import { useRealtimeIssues } from '@/hooks/useRealtimeIssues'
import { IssueCard } from '@/app/components/ui/IssueCard'
import { Navbar, Footer } from '@/app/components/shared'
import { BackButton } from '@/app/components/ui'

type FilterType = 'nearMe' | 'mostUpvoted' | 'oldestUnresolved' | 'recentlyResolved'
type SeverityFilter = 'all' | 'low' | 'medium' | 'high' | 'critical'

const CATEGORIES = [
  { id: 1, name: 'Road Maintenance' },
  { id: 2, name: 'Sanitation & Waste' },
  { id: 3, name: 'Public Safety' },
  { id: 4, name: 'Parks & Recreation' },
  { id: 5, name: 'Graffiti & Vandalism' },
]

const CATEGORY_NAMES: Record<number, string> = {
  1: 'Road Maintenance',
  2: 'Sanitation & Waste',
  3: 'Public Safety',
  4: 'Parks & Recreation',
  5: 'Graffiti & Vandalism',
}

const PRIORITY_TO_SEVERITY: Record<string, 'low' | 'medium' | 'high' | 'critical'> = {
  low: 'low',
  medium: 'medium',
  high: 'high',
  emergency: 'critical',
}

const SEVERITY_TO_PRIORITY: Record<SeverityFilter, string[]> = {
  all: ['low', 'medium', 'high', 'emergency'],
  low: ['low'],
  medium: ['medium'],
  high: ['high'],
  critical: ['emergency'],
}

function formatTimeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const h = Math.floor(diff / 3_600_000)
  if (h < 1) return 'just now'
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  return `${d}d ago`
}

export default function CommunityFeedPage() {
  const [filter, setFilter] = useState<FilterType>('nearMe')
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all')
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null)
  const [upvotedIds, setUpvotedIds] = useState<Set<string>>(new Set())

  const { issues: rawIssues, loading } = useRealtimeIssues(
    selectedCategory ? { category_id: selectedCategory } : undefined
  )

  // Apply severity + sort filters client-side
  const displayIssues = useMemo(() => {
    let issues = [...rawIssues]

    // Severity filter
    if (severityFilter !== 'all') {
      const allowed = SEVERITY_TO_PRIORITY[severityFilter]
      issues = issues.filter((i) => allowed.includes(i.priority_level))
    }

    // Sort
    if (filter === 'mostUpvoted') {
      issues.sort((a, b) => (b.impact_score ?? 0) - (a.impact_score ?? 0))
    } else if (filter === 'oldestUnresolved') {
      issues = issues.filter((i) => i.status !== 'resolved' && i.status !== 'closed')
      issues.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    } else if (filter === 'recentlyResolved') {
      issues = issues.filter((i) => i.status === 'resolved')
      issues.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    } else {
      // nearMe — just show newest first
      issues.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    }

    return issues
  }, [rawIssues, filter, severityFilter])

  const handleUpvote = async (id: string, upvote: boolean) => {
    const method = upvote ? 'POST' : 'DELETE'
    try {
      await fetch(`/api/issues/${id}/upvote`, { method })
      setUpvotedIds((prev) => {
        const next = new Set(prev)
        upvote ? next.add(id) : next.delete(id)
        return next
      })
    } catch {/* ignore — optimistic update already applied in IssueCard */}
  }

  const handleFilterChange = (newFilter: FilterType) => setFilter(newFilter)
  const handleCategoryChange = (categoryId: number | null) => setSelectedCategory(categoryId)

  return (
    <div className="page-wrapper min-h-screen bg-surface flex flex-col">
      <Navbar />
      <main className="pt-24 pb-20 px-4 md:px-8 max-w-4xl mx-auto flex-1 w-full min-w-0">
        <BackButton />

        <div className="mb-8">
          <h1 className="text-4xl font-extrabold font-headline text-on-surface tracking-tight mb-2">
            Community Feed
          </h1>
          <p className="text-on-surface-variant">
            Issues reported in your area
            {!loading && rawIssues.length > 0 && (
              <span className="ml-2 text-primary font-semibold">· {rawIssues.length} issues</span>
            )}
          </p>
        </div>

        {/* Filter Bar */}
        <div className="bg-surface-container-lowest rounded-xl p-4 md:p-6 shadow-sm mb-8 space-y-3 overflow-hidden">
          {/* Primary Filter Buttons */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
            {(['nearMe', 'mostUpvoted', 'oldestUnresolved', 'recentlyResolved'] as const).map((f) => (
              <button
                key={f}
                onClick={() => handleFilterChange(f)}
                className={`px-3 py-2 rounded-lg font-semibold text-xs md:text-sm transition-all text-center ${
                  filter === f
                    ? 'bg-primary text-white'
                    : 'bg-surface-container text-on-surface hover:bg-surface-container-high'
                }`}
              >
                {f === 'nearMe' ? 'Near Me'
                  : f === 'mostUpvoted' ? 'Most Upvoted'
                  : f === 'oldestUnresolved' ? 'Oldest Unresolved'
                  : 'Recently Resolved'}
              </button>
            ))}
          </div>

          {/* Category Filter — scrollable row */}
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => handleCategoryChange(null)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full font-semibold text-xs whitespace-nowrap transition-all ${
                selectedCategory === null
                  ? 'bg-primary text-white'
                  : 'bg-surface-container text-on-surface hover:bg-surface-container-high'
              }`}
            >
              All Categories
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleCategoryChange(cat.id)}
                className={`flex-shrink-0 px-3 py-1.5 rounded-full font-semibold text-xs whitespace-nowrap transition-all ${
                  selectedCategory === cat.id
                    ? 'bg-primary text-white'
                    : 'bg-surface-container text-on-surface hover:bg-surface-container-high'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Severity Filter */}
          <div>
            <label className="block text-sm font-semibold text-on-surface mb-2">Severity</label>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as SeverityFilter)}
              className="w-full px-4 py-2 rounded-lg border border-outline-variant bg-surface focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="all">All Severities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical / Emergency</option>
            </select>
          </div>
        </div>

        {/* Issues Feed */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-surface-container-lowest rounded-xl p-6 shadow-sm animate-pulse">
                <div className="space-y-3">
                  <div className="h-4 bg-surface-container rounded w-3/4" />
                  <div className="h-4 bg-surface-container rounded w-1/2" />
                  <div className="flex gap-2">
                    {[1, 2, 3].map((j) => (
                      <div key={j} className="h-6 bg-surface-container rounded w-20" />
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : displayIssues.length === 0 ? (
          <div className="text-center py-16">
            <span className="material-symbols-outlined text-6xl text-primary/20 block mb-4">
              check_circle
            </span>
            <h3 className="text-xl font-bold font-headline text-on-surface mb-2">
              No issues found
            </h3>
            <p className="text-on-surface-variant">Try adjusting your filters or check back later.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {displayIssues.map((issue, idx) => (
              <div
                key={issue.id}
                style={{ animation: `slideInUp 0.5s ease-out ${idx * 60}ms both` }}
              >
                <IssueCard
                  id={issue.id}
                  title={issue.title}
                  category={CATEGORY_NAMES[issue.category_id] ?? 'Other'}
                  severity={PRIORITY_TO_SEVERITY[issue.priority_level] ?? 'medium'}
                  status={issue.status}
                  location={issue.ward_id ? `Ward ${issue.ward_id}` : 'Unknown location'}
                  reportCount={1}
                  upvoteCount={issue.impact_score ?? 0}
                  timeAgo={formatTimeAgo(issue.created_at)}
                  animated={false}
                  hasUpvoted={upvotedIds.has(issue.id)}
                  isAnonymous={issue.is_anonymous ?? false}
                  submitterName={issue.profiles?.display_name ?? undefined}
                  onUpvote={handleUpvote}
                />
              </div>
            ))}
          </div>
        )}

        <style>{`
          @keyframes slideInUp {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}</style>
      </main>
      <Footer />
    </div>
  )
}
