'use client'

export const dynamic = 'force-dynamic'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import nextDynamic from 'next/dynamic'
import { Navbar, Footer } from './components/shared'
import { Button, Card, Badge, ProgressRing } from './components/ui'
import { createClient } from '@/lib/supabase/client'

const AnalyticsCharts = nextDynamic(
  () => import('./components/features/AnalyticsCharts'),
  { ssr: false, loading: () => <div className="h-64 animate-pulse bg-surface-container-low rounded-xl" /> }
)

const CATEGORY_SHORT_NAMES: Record<number, string> = {
  1: 'Roads',
  2: 'Sanitation',
  3: 'Safety',
  4: 'Parks',
  5: 'Graffiti',
}

const STATUS_LABELS: Record<string, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
}

const CATEGORY_ICONS: Record<number, string> = {
  1: 'construction',
  2: 'delete',
  3: 'shield',
  4: 'park',
  5: 'format_paint',
}

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)
  if (seconds < 60) return 'Just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

function statusToBadgeVariant(status: string, priority: string): 'urgent' | 'in-progress' | 'resolved' | 'reported' {
  if (status === 'resolved' || status === 'closed') return 'resolved'
  if (status === 'in_progress') return 'in-progress'
  if (priority === 'emergency' || priority === 'high') return 'urgent'
  return 'reported'
}

interface RecentIssue {
  id: string
  title: string
  status: string
  priority_level: string
  category_id: number
  impact_score: number
  created_at: string
}

// Counter Animation Hook
function useCounter(end: number, duration: number = 1500) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    let startValue = 0
    const incrementTime = (duration / end) * 10
    const timer = setInterval(() => {
      startValue += Math.ceil(end / (duration / incrementTime))
      if (startValue >= end) {
        setCount(end)
        clearInterval(timer)
      } else {
        setCount(startValue)
      }
    }, incrementTime)

    return () => clearInterval(timer)
  }, [end, duration])

  return count
}

export default function Dashboard() {
  const activeIssues = useCounter(412)
  const resolvedIssues = useCounter(1284)

  const [categoryData, setCategoryData] = useState<{ category: string; count: number }[]>([])
  const [statusData, setStatusData] = useState<{ status: string; count: number }[]>([])
  const [recentIssues, setRecentIssues] = useState<RecentIssue[]>([])

  useEffect(() => {
    const fetchData = async () => {
      const supabase = createClient()

      const { data } = await supabase.from('issues').select('category_id, status')
      if (data) {
        const catCounts: Record<number, number> = {}
        const stCounts: Record<string, number> = {}
        for (const issue of data) {
          catCounts[issue.category_id] = (catCounts[issue.category_id] ?? 0) + 1
          stCounts[issue.status] = (stCounts[issue.status] ?? 0) + 1
        }
        setCategoryData(
          Object.entries(catCounts).map(([id, count]) => ({
            category: CATEGORY_SHORT_NAMES[Number(id)] ?? 'Other',
            count,
          }))
        )
        setStatusData(
          Object.entries(stCounts).map(([status, count]) => ({
            status: STATUS_LABELS[status] ?? status,
            count,
          }))
        )
      }

      const { data: recent } = await supabase
        .from('issues')
        .select('id, title, status, priority_level, category_id, impact_score, created_at')
        .order('created_at', { ascending: false })
        .limit(3)
      if (recent) setRecentIssues(recent)
    }
    fetchData()
  }, [])

  return (
    <div className="page-wrapper min-h-screen bg-surface flex flex-col">
      <Navbar />

      <main className="pt-24 pb-20 px-4 md:px-8 max-w-7xl mx-auto flex-1 w-full min-w-0">
        {/* Hero Section */}
        <section className="mb-20 py-12">
          <div className="bg-gradient-to-br from-primary to-primary-container rounded-lg p-8 md:p-12 lg:p-16 text-white relative overflow-hidden">
            <div className="relative z-10">
              <h1 className="text-display-lg font-manrope font-bold mb-4">
                Civic Dashboard
              </h1>
              <p className="text-title-md max-w-2xl mb-8 opacity-90">
                Track civic issues in real-time. See community impact and stay connected.
              </p>
              <Link href="/report">
                <Button variant="primary" size="lg" className="!bg-white !text-primary hover:!bg-gray-100">
                  Report an Issue
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="mb-20">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {/* Active Issues Card */}
            <Card variant="elevated" padding="lg">
              <div className="flex flex-col items-center justify-center text-center gap-4 h-full">
                <div className="w-12 h-12 rounded-full bg-primary bg-opacity-10 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary text-2xl">report_problem</span>
                </div>
                <div>
                  <h3 className="text-headline-lg font-bold text-primary mb-2">
                    {activeIssues.toLocaleString()}
                  </h3>
                  <p className="text-body-md text-on-surface-variant">
                    Active Issues
                  </p>
                </div>
              </div>
            </Card>

            {/* Resolved Issues Card */}
            <Card variant="elevated" padding="lg">
              <div className="flex flex-col items-center justify-center text-center gap-4 h-full">
                <div className="w-12 h-12 rounded-full bg-secondary bg-opacity-10 flex items-center justify-center">
                  <span className="material-symbols-outlined text-secondary text-2xl">check_circle</span>
                </div>
                <div>
                  <h3 className="text-headline-lg font-bold text-secondary mb-2">
                    {resolvedIssues.toLocaleString()}
                  </h3>
                  <p className="text-body-md text-on-surface-variant">
                    Total Resolved
                  </p>
                </div>
              </div>
            </Card>

            {/* Community Engagement Ring */}
            <Card variant="elevated" padding="lg">
              <div className="flex flex-col items-center justify-center text-center gap-4 h-full">
                <ProgressRing
                  percentage={75}
                  size="md"
                  color="#572500"
                  backgroundColor="#ffdbc8"
                  showLabel
                  label="75%"
                />
                <div>
                  <p className="text-body-md text-on-surface-variant">
                    Community Engagement
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* Impact Analytics Section */}
        <section className="mb-20">
          <h2 className="text-headline-lg font-bold text-on-surface mb-4 text-center">
            Impact Analytics
          </h2>
          <p className="text-center text-on-surface-variant mb-8">
            Live breakdown of issues by category and resolution status
          </p>
          <AnalyticsCharts categoryData={categoryData} statusData={statusData} />
        </section>

        {/* How It Works Section */}
        <section className="mb-20">
          <h2 className="text-headline-lg font-bold text-on-surface mb-12 text-center">
            How Civic Works
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                icon: 'edit',
                title: 'Report Issues',
                description: 'Submit photos, location, and details about civic issues in your area.',
                bgColor: '#003364',
              },
              {
                icon: 'trending_up',
                title: 'Track Progress',
                description: 'Monitor issue status in real-time and get updates from authorities.',
                bgColor: '#48626e',
              },
              {
                icon: 'groups',
                title: 'Community Impact',
                description: 'See how collective reports drive real change in your city.',
                bgColor: '#572500',
              },
            ].map((item, index) => (
              <Card
                key={index}
                variant="bordered"
                padding="lg"
                className="flex flex-col items-center text-center transition-all duration-300 hover:shadow-lg hover:-translate-y-1"
              >
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center mb-4"
                  style={{ backgroundColor: item.bgColor + '1a' }}
                >
                  <span
                    className="material-symbols-outlined text-2xl"
                    style={{ color: item.bgColor }}
                  >
                    {item.icon}
                  </span>
                </div>
                <h3 className="text-title-lg font-bold text-on-surface mb-2">
                  {item.title}
                </h3>
                <p className="text-body-md text-on-surface-variant">
                  {item.description}
                </p>
              </Card>
            ))}
          </div>
        </section>

        {/* Issue Categories Section */}
        <section className="mb-20">
          <h2 className="text-headline-lg font-bold text-on-surface mb-12 text-center">
            Issue Categories
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { name: 'Potholes', count: 148, icon: 'construction' },
              { name: 'Streetlights', count: 92, icon: 'light_mode' },
              { name: 'Drainage', count: 67, icon: 'water' },
              { name: 'Parks', count: 54, icon: 'park' },
            ].map((category, index) => (
              <Card
                key={index}
                variant="bordered"
                padding="md"
                className="flex flex-col items-center text-center transition-all duration-300 hover:scale-105"
              >
                <div className="w-12 h-12 rounded-full flex items-center justify-center mb-3" style={{ backgroundColor: '#0033641a' }}>
                  <span className="material-symbols-outlined text-primary text-2xl">{category.icon}</span>
                </div>
                <h3 className="text-title-sm font-bold text-on-surface mb-1">
                  {category.name}
                </h3>
                <p className="text-body-sm text-on-surface-variant">
                  {category.count} reports
                </p>
              </Card>
            ))}
          </div>
        </section>

        {/* Recently Reported Section */}
        <section className="mb-20">
          <h2 className="text-headline-lg font-bold text-on-surface mb-12 text-center">
            Recently Reported
          </h2>

          <div className="space-y-4">
            {recentIssues.length === 0 ? (
              <Card variant="bordered" padding="lg" className="text-center">
                <p className="text-on-surface-variant text-sm">No issues reported yet.</p>
              </Card>
            ) : (
              recentIssues.map((issue) => (
                <Link key={issue.id} href={`/tracking/${issue.id}`}>
                  <Card
                    variant="bordered"
                    padding="lg"
                    className="flex items-start justify-between gap-4 hover:shadow-md transition-shadow cursor-pointer"
                  >
                    <div className="flex items-start gap-4 flex-1 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <span className="material-symbols-outlined text-primary text-xl">
                          {CATEGORY_ICONS[issue.category_id] ?? 'report'}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-title-sm font-bold text-on-surface mb-1 truncate">
                          {issue.title}
                        </h3>
                        <div className="flex items-center gap-3 mb-2">
                          <p className="text-body-sm text-on-surface-variant">
                            🕐 {timeAgo(issue.created_at)}
                          </p>
                          <span className="text-on-surface-variant">·</span>
                          <p className="text-body-sm text-on-surface-variant">
                            {CATEGORY_SHORT_NAMES[issue.category_id] ?? 'Other'}
                          </p>
                        </div>
                        <p className="text-body-sm text-primary font-semibold">
                          {issue.impact_score ?? 0} impact score
                        </p>
                      </div>
                    </div>
                    <div className="flex-shrink-0">
                      <Badge variant={statusToBadgeVariant(issue.status, issue.priority_level)} size="md">
                        {STATUS_LABELS[issue.status] ?? issue.status}
                      </Badge>
                    </div>
                  </Card>
                </Link>
              ))
            )}
          </div>

          <div className="text-center mt-8">
            <Link href="/feed">
              <Button variant="secondary" size="md">View All Issues</Button>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
