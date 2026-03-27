'use client'

export const dynamic = 'force-dynamic'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import nextDynamic from 'next/dynamic'
import { useRealtimeIssue } from '@/hooks/useRealtimeIssue'
import { createClient } from '@/lib/supabase/client'
import { Navbar, Footer } from '../../components/shared'
import { BackButton } from '../../components/ui'

const LocationMap = nextDynamic(() => import('../../components/ui/LocationMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-surface-container">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  ),
})

const CATEGORY_NAMES: Record<number, string> = {
  1: 'Road Maintenance',
  2: 'Sanitation & Waste',
  3: 'Public Safety',
  4: 'Parks & Recreation',
  5: 'Graffiti & Vandalism',
}

const STATUS_PROGRESS: Record<string, number> = {
  open: 10,
  in_progress: 55,
  resolved: 100,
  closed: 100,
}

const STATUS_LABELS: Record<string, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
}

interface TimelineEntry {
  id: string
  title: string
  time: string
  status: 'done' | 'current' | 'pending'
}

interface MediaItem {
  id: string
  file_url: string
  media_type: string
}

export default function TrackingPage({ params }: { params: { id: string } }) {
  const searchParams = useSearchParams()
  const { issue, loading } = useRealtimeIssue(params.id)
  const [timeline, setTimeline] = useState<TimelineEntry[]>([])
  const [elapsed, setElapsed] = useState(0)
  const [animatedPercentage, setAnimatedPercentage] = useState(0)
  const [visibleItems, setVisibleItems] = useState<boolean[]>([])
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([])
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const touchStartX = useRef<number>(0)

  // Coords from URL params (fastest — set by /report on submit)
  const lat = parseFloat(searchParams.get('lat') ?? '')
  const lng = parseFloat(searchParams.get('lng') ?? '')
  const urlCoords: [number, number] | null = !isNaN(lat) && !isNaN(lng) ? [lat, lng] : null

  const [fetchedCoords, setFetchedCoords] = useState<[number, number] | null>(null)
  const mapCoords = urlCoords ?? fetchedCoords

  // If no URL coords (e.g. navigated directly), fetch from DB via RPC
  useEffect(() => {
    if (urlCoords) return
    const fetchCoords = async () => {
      const supabase = createClient()
      const { data } = await supabase.rpc('get_issue_coords', { p_issue_id: params.id })
      if (data?.[0]) setFetchedCoords([data[0].lat, data[0].lng])
    }
    fetchCoords()
  }, [params.id, urlCoords])

  // Initialise timer from actual issue creation time (so it doesn't restart at 0 on every page load)
  useEffect(() => {
    if (!issue?.created_at) return
    const created = new Date(issue.created_at).getTime()
    setElapsed(Math.floor((Date.now() - created) / 1000))
  }, [issue?.created_at])

  // Tick every second
  useEffect(() => {
    const interval = setInterval(() => setElapsed((p) => p + 1), 1000)
    return () => clearInterval(interval)
  }, [])

  // Animate progress ring to issue's real progress
  useEffect(() => {
    const target = STATUS_PROGRESS[issue?.status ?? 'open'] ?? 10
    const interval = setInterval(() => {
      setAnimatedPercentage((prev) => {
        if (prev < target) return Math.min(prev + 1, target)
        clearInterval(interval)
        return target
      })
    }, 15)
    return () => clearInterval(interval)
  }, [issue?.status])

  // Fetch timeline events for this issue
  useEffect(() => {
    const fetchTimeline = async () => {
      const supabase = createClient()
      const { data } = await supabase
        .from('timeline_events')
        .select('*')
        .eq('issue_id', params.id)
        .order('created_at', { ascending: true })

      if (data && data.length > 0) {
        const entries: TimelineEntry[] = data.map((ev, i) => ({
          id: ev.id,
          title: ev.event_type ?? ev.status ?? 'Update',
          time: new Date(ev.created_at).toLocaleString(),
          status: i === data.length - 1 ? 'current' : 'done',
        }))
        setTimeline(entries)
      } else {
        // Default timeline based on issue status
        const base: TimelineEntry[] = [
          {
            id: '1',
            title: 'Report Submitted',
            time: issue?.created_at ? new Date(issue.created_at).toLocaleString() : '',
            status: 'done',
          },
          {
            id: '2',
            title: 'Department Notified',
            time: 'Pending assignment',
            status: issue?.status === 'open' ? 'current' : 'done',
          },
          {
            id: '3',
            title: 'Under Review',
            time: 'Awaiting inspection',
            status: issue?.status === 'in_progress' ? 'current' : issue?.status === 'resolved' || issue?.status === 'closed' ? 'done' : 'pending',
          },
          {
            id: '4',
            title: 'Issue Resolved',
            time: 'Completion pending',
            status: issue?.status === 'resolved' || issue?.status === 'closed' ? 'done' : 'pending',
          },
        ]
        setTimeline(base)
      }
    }
    if (params.id) fetchTimeline()
  }, [params.id, issue?.status, issue?.created_at])

  // Stagger timeline animations
  useEffect(() => {
    setVisibleItems(new Array(timeline.length).fill(false))
    timeline.forEach((_, i) => {
      setTimeout(() => {
        setVisibleItems((prev) => {
          const next = [...prev]
          next[i] = true
          return next
        })
      }, i * 150)
    })
  }, [timeline.length])

  // Fetch media attachments for this issue
  useEffect(() => {
    const fetchMedia = async () => {
      const supabase = createClient()
      const { data } = await supabase
        .from('media')
        .select('id, file_url, media_type')
        .eq('issue_id', params.id)
        .order('created_at', { ascending: true })
      if (data) setMediaItems(data)
    }
    if (params.id) fetchMedia()
  }, [params.id])

  // Lightbox keyboard navigation
  useEffect(() => {
    if (selectedIndex === null) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIndex(null)
      if (e.key === 'ArrowRight') setSelectedIndex((p) => p !== null ? (p + 1) % mediaItems.length : 0)
      if (e.key === 'ArrowLeft') setSelectedIndex((p) => p !== null ? (p - 1 + mediaItems.length) % mediaItems.length : 0)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [selectedIndex, mediaItems.length])

  // Touch swipe handlers for lightbox
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX
  }, [])

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    const diff = e.changedTouches[0].clientX - touchStartX.current
    if (Math.abs(diff) > 50) {
      if (diff < 0) setSelectedIndex((p) => p !== null ? (p + 1) % mediaItems.length : 0)
      else setSelectedIndex((p) => p !== null ? (p - 1 + mediaItems.length) % mediaItems.length : 0)
    }
  }, [mediaItems.length])

  const days = Math.floor(elapsed / 86400)
  const hours = Math.floor((elapsed % 86400) / 3600)
  const minutes = Math.floor((elapsed % 3600) / 60)
  const seconds = elapsed % 60
  const timerString = days > 0
    ? `${days}d ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
    : `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`

  const circumference = 2 * Math.PI * 70
  const offset = circumference - (animatedPercentage / 100) * circumference

  if (loading) {
    return (
      <div className="page-wrapper min-h-screen bg-surface flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </main>
        <Footer />
      </div>
    )
  }

  const issueTitle = issue?.title ?? 'Issue Report'
  const issueStatus = issue?.status ?? 'open'
  const issueCategory = CATEGORY_NAMES[issue?.category_id] ?? 'General'
  const issuePriority = issue?.priority_level ?? 'medium'
  const issueDescription = issue?.description ?? ''
  const issueImpact = issue?.impact_score ?? 0

  return (
    <div className="page-wrapper min-h-screen bg-surface flex flex-col">
      <Navbar />

      <main className="pt-24 pb-20 px-4 md:px-8 max-w-7xl mx-auto flex-1 w-full min-w-0">
        <BackButton />

        {/* Header */}
        <header className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className={`px-3 py-1 rounded-full text-xs font-semibold tracking-wide uppercase ${
                issueStatus === 'resolved' || issueStatus === 'closed'
                  ? 'bg-secondary-container text-on-secondary-container'
                  : issueStatus === 'in_progress'
                  ? 'bg-tertiary-container text-on-tertiary-container'
                  : 'bg-primary-fixed text-on-primary-fixed'
              }`}>
                {STATUS_LABELS[issueStatus]}
              </span>
              <span className="text-on-surface-variant text-sm font-medium">
                Report #{params.id.slice(0, 8).toUpperCase()}
              </span>
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold font-manrope tracking-tight text-primary leading-tight">
              {issueTitle}
            </h1>
          </div>

          {/* Timer & Impact */}
          <div className="bg-surface-container-lowest p-6 rounded-xl shadow-[0px_20px_40px_rgba(25,28,30,0.06)] border border-outline-variant/10 flex items-center gap-4 w-full md:w-auto">
            <div className="flex flex-col">
              <span className="text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-1">
                Response Timer
              </span>
              <span className="text-3xl font-mono font-bold text-primary">{timerString}</span>
            </div>
            <div className="h-12 w-[2px] bg-surface-container" />
            <div className="flex flex-col">
              <span className="text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-1">
                Impact Score
              </span>
              <div className="flex items-center gap-1 text-primary">
                <span className="text-3xl font-bold">{issueImpact}</span>
                <span className="material-symbols-outlined text-primary">trending_up</span>
              </div>
            </div>
          </div>
        </header>

        {/* Main Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Left: Map + Details + Media Gallery */}
          <div className="md:col-span-8 flex flex-col gap-6">
            <section className="bg-surface-container-lowest rounded-xl overflow-hidden shadow-[0px_20px_40px_rgba(25,28,30,0.06)]">
              <div className="h-80 w-full relative">
                {mapCoords ? (
                  <LocationMap
                    position={mapCoords}
                    onPositionChange={() => {}}
                    readOnly
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-surface-container">
                    <div className="text-center">
                      <span className="material-symbols-outlined text-6xl text-primary block mb-2">location_on</span>
                      <p className="text-on-surface-variant text-sm">Location pinned</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-5 md:p-6">
                <h3 className="text-lg font-bold font-manrope mb-3">Issue Description</h3>
                <p className="text-on-surface-variant leading-relaxed mb-6">
                  {issueDescription || 'No description provided.'}
                </p>
                <div className="flex flex-wrap gap-3">
                  <div className="flex items-center gap-2 px-4 py-2 bg-surface-container-low rounded-lg">
                    <span className="material-symbols-outlined text-primary text-xl">category</span>
                    <span className="text-sm font-medium">{issueCategory}</span>
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 bg-surface-container-low rounded-lg">
                    <span className="material-symbols-outlined text-primary text-xl">priority_high</span>
                    <span className="text-sm font-medium capitalize">{issuePriority} Priority</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Evidence Media Gallery */}
            {mediaItems.length > 0 && (
              <section className="bg-surface-container-lowest rounded-xl overflow-hidden shadow-[0px_20px_40px_rgba(25,28,30,0.06)]">
                <div className="p-5 md:p-6 pb-3">
                  <h3 className="text-lg font-bold font-manrope flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>photo_library</span>
                    Evidence Photos
                    <span className="ml-1 text-sm font-normal text-on-surface-variant">
                      ({mediaItems.filter((m) => m.media_type !== 'video').length} photo{mediaItems.filter((m) => m.media_type !== 'video').length !== 1 ? 's' : ''}
                      {mediaItems.filter((m) => m.media_type === 'video').length > 0 && `, ${mediaItems.filter((m) => m.media_type === 'video').length} video${mediaItems.filter((m) => m.media_type === 'video').length !== 1 ? 's' : ''}`})
                    </span>
                  </h3>
                </div>

                {/* Responsive grid — 2 cols on mobile, 3 on sm+ */}
                <div className="px-4 pb-5 md:px-5 grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {mediaItems.map((item, i) =>
                    item.media_type === 'video' ? (
                      <div key={item.id} className="aspect-square rounded-xl overflow-hidden bg-surface-container relative">
                        <video
                          src={item.file_url}
                          controls
                          playsInline
                          className="w-full h-full object-cover"
                          preload="metadata"
                        />
                      </div>
                    ) : (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedIndex(i)}
                        className="aspect-square rounded-xl overflow-hidden bg-surface-container relative group focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        aria-label={`View evidence photo ${i + 1}`}
                      >
                        <img
                          src={item.file_url}
                          alt={`Evidence ${i + 1}`}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 group-active:scale-95"
                          loading="lazy"
                        />
                        {/* Hover/focus zoom hint */}
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 group-active:bg-black/35 transition-colors flex items-center justify-center">
                          <span className="material-symbols-outlined text-white text-3xl drop-shadow-lg opacity-0 group-hover:opacity-100 group-active:opacity-100 transition-opacity">
                            zoom_in
                          </span>
                        </div>
                      </button>
                    )
                  )}
                </div>
              </section>
            )}
          </div>

          {/* Right: Status + Timeline */}
          <aside className="md:col-span-4 flex flex-col gap-6">
            {/* Status Card */}
            <section className="bg-gradient-to-br from-primary to-primary-container p-8 rounded-xl shadow-xl text-white">
              <h3 className="text-lg font-bold font-manrope mb-6 opacity-90">Civic Pulse Status</h3>
              <div className="flex flex-col items-center">
                <div className="relative w-40 h-40 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="80" cy="80" r="70" fill="transparent" stroke="white" strokeWidth="12" opacity="0.2" />
                    <circle
                      cx="80" cy="80" r="70" fill="transparent" stroke="white" strokeWidth="12"
                      strokeDasharray={circumference}
                      strokeDashoffset={offset}
                      style={{ transition: 'stroke-dashoffset 0.3s ease-out' }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-4xl font-extrabold font-manrope">{Math.round(animatedPercentage)}%</span>
                    <span className="text-[10px] uppercase font-bold tracking-tighter opacity-70">Complete</span>
                  </div>
                </div>
                <p className="mt-6 text-center text-sm font-medium opacity-80 leading-relaxed">
                  {issueStatus === 'open' && 'Report received. Awaiting department review.'}
                  {issueStatus === 'in_progress' && 'Team dispatched. Work in progress.'}
                  {(issueStatus === 'resolved' || issueStatus === 'closed') && 'Issue resolved. Thank you for reporting!'}
                </p>
              </div>
            </section>

            {/* Timeline */}
            <section className="bg-surface-container-lowest p-8 rounded-xl shadow-[0px_20px_40px_rgba(25,28,30,0.06)] flex-grow">
              <h3 className="text-lg font-bold font-manrope mb-8">Incident Timeline</h3>
              <div className="relative space-y-10 before:content-[''] before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-surface-container">
                {timeline.map((entry, index) => (
                  <div
                    key={entry.id}
                    className={`relative pl-10 transition-all duration-500 ${
                      visibleItems[index] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                    } ${entry.status === 'pending' ? 'opacity-40' : ''}`}
                  >
                    {entry.status === 'done' && (
                      <div className="absolute left-0 top-1 w-6 h-6 bg-primary rounded-full flex items-center justify-center z-10">
                        <span className="material-symbols-outlined text-[14px] text-white" style={{ fontWeight: 700 }}>check</span>
                      </div>
                    )}
                    {entry.status === 'current' && (
                      <div className="absolute left-0 top-1 w-6 h-6 bg-white border-4 border-primary rounded-full z-10 animate-pulse" />
                    )}
                    {entry.status === 'pending' && (
                      <div className="absolute left-0 top-1 w-6 h-6 bg-surface-container rounded-full z-10" />
                    )}
                    <h4 className={`text-sm font-bold ${entry.status === 'current' ? 'text-primary' : 'text-on-surface'}`}>
                      {entry.title}
                    </h4>
                    <p className="text-xs text-on-surface-variant mt-1">{entry.time}</p>
                    {entry.status === 'current' && (
                      <span className="inline-block mt-2 px-2 py-1 bg-primary-fixed text-on-primary-fixed text-[10px] font-bold rounded">
                        LIVE
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* Impact */}
            <section className="bg-surface-container-low p-6 rounded-xl border-t-2 border-primary">
              <div className="flex items-center gap-4">
                <div className="bg-white p-3 rounded-lg shadow-sm">
                  <span className="material-symbols-outlined text-primary text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                    shield_with_heart
                  </span>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-primary">Community Impact</h4>
                  <p className="text-2xl font-black text-on-surface tracking-tight">{issueImpact} Points</p>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </main>

      <Footer />

      {/* Lightbox — full-screen image viewer */}
      {selectedIndex !== null && mediaItems[selectedIndex] && (
        <div
          className="fixed inset-0 z-[9999] bg-black/92 flex items-center justify-center"
          onClick={() => setSelectedIndex(null)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          role="dialog"
          aria-modal="true"
          aria-label="Image viewer"
        >
          {/* Main image */}
          <img
            src={mediaItems[selectedIndex].file_url}
            alt={`Evidence ${selectedIndex + 1}`}
            className="max-w-[92vw] max-h-[80vh] object-contain rounded-2xl shadow-2xl select-none"
            onClick={(e) => e.stopPropagation()}
            draggable={false}
          />

          {/* Close button */}
          <button
            type="button"
            onClick={() => setSelectedIndex(null)}
            className="absolute top-4 right-4 bg-white/15 hover:bg-white/30 active:bg-white/40 text-white p-3 rounded-full transition-colors"
            aria-label="Close"
          >
            <span className="material-symbols-outlined text-2xl">close</span>
          </button>

          {/* Counter pill */}
          {mediaItems.length > 1 && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-black/60 text-white text-sm font-semibold px-4 py-2 rounded-full pointer-events-none select-none">
              {selectedIndex + 1} / {mediaItems.filter((m) => m.media_type !== 'video').length + mediaItems.filter((m) => m.media_type === 'video').length}
            </div>
          )}

          {/* Prev / Next — visible when multiple items */}
          {mediaItems.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setSelectedIndex((p) => p !== null ? (p - 1 + mediaItems.length) % mediaItems.length : 0) }}
                className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/15 hover:bg-white/30 active:bg-white/40 text-white p-3 rounded-full transition-colors"
                aria-label="Previous photo"
              >
                <span className="material-symbols-outlined text-2xl">chevron_left</span>
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setSelectedIndex((p) => p !== null ? (p + 1) % mediaItems.length : 0) }}
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/15 hover:bg-white/30 active:bg-white/40 text-white p-3 rounded-full transition-colors"
                aria-label="Next photo"
              >
                <span className="material-symbols-outlined text-2xl">chevron_right</span>
              </button>
            </>
          )}

          {/* Swipe hint on mobile (shown only when multiple images) */}
          {mediaItems.length > 1 && (
            <p className="absolute bottom-16 left-1/2 -translate-x-1/2 text-white/50 text-xs pointer-events-none select-none sm:hidden">
              Swipe to browse
            </p>
          )}
        </div>
      )}
    </div>
  )
}
