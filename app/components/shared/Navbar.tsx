'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Button } from '../ui'
import { useNotifications } from '@/hooks/useNotifications'
import { createClient } from '@/lib/supabase/client'
import { signOut } from '@/lib/supabase/auth'

export const Navbar: React.FC = () => {
  const pathname = usePathname()
  const router = useRouter()
  const [showNotifications, setShowNotifications] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [showMobileMenu, setShowMobileMenu] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [avatarError, setAvatarError] = useState(false)
  const { notifications, unreadCount, markAsRead } = useNotifications()

  useEffect(() => {
    const getUser = async () => {
      const supabase = createClient()
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.user) setUser(session.user)
      setLoading(false)
    }
    getUser()

    const supabase = createClient()
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => subscription?.unsubscribe()
  }, [])

  // Close mobile menu on route change
  useEffect(() => {
    setShowMobileMenu(false)
    setShowUserMenu(false)
    setShowNotifications(false)
  }, [pathname])

  const handleLogout = async () => {
    await signOut()
    setUser(null)
    setShowUserMenu(false)
    setShowMobileMenu(false)
    router.push('/')
  }

  const isActive = (href: string) => {
    if (href === '/' && pathname === '/') return true
    if (href !== '/' && pathname.startsWith(href)) return true
    return false
  }

  const navLinks = [
    { href: '/', label: 'Dashboard' },
    { href: '/report', label: 'Reports' },
    { href: '/feed', label: 'Community' },
    { href: '/about', label: 'About' },
  ]

  const displayName = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split('@')[0] || 'User'
  const avatarLetter = (user?.email?.[0] || 'U').toUpperCase()

  return (
    <nav className="fixed top-0 w-full z-50 glass-header shadow-lg">
      {/* Main navbar row */}
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between w-full gap-2">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 flex-shrink-0">
          <div className="w-8 h-8 rounded-md bg-gradient-to-br from-primary to-primary-container flex items-center justify-center">
            <span className="text-white font-bold text-lg font-manrope">C</span>
          </div>
          <span className="text-headline-sm font-manrope font-bold text-on-surface">Civic</span>
        </Link>

        {/* Desktop Nav Links */}
        <div className="hidden md:flex items-center gap-5">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`text-body-md transition-all relative pb-1 whitespace-nowrap ${
                isActive(link.href)
                  ? 'text-on-surface font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-primary after:rounded-full'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Right Side */}
        <div className="flex items-center gap-2">
          {/* Notification Bell */}
          <div className="relative">
            <button
              onTouchEnd={(e) => { e.preventDefault(); setShowNotifications(prev => !prev); setShowUserMenu(false) }}
              onClick={() => { setShowNotifications(prev => !prev); setShowUserMenu(false) }}
              className="relative p-2 text-on-surface hover:bg-surface-container rounded-lg transition-colors"
            >
              <span className="material-symbols-outlined">notifications</span>
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-error text-on-error rounded-full text-xs font-bold flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-surface-container-lowest rounded-xl shadow-lg border border-outline-variant/20 overflow-hidden z-50">
                <div className="p-4 border-b border-outline-variant/20">
                  <h3 className="font-bold text-on-surface">Notifications</h3>
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-4 text-center text-on-surface-variant">
                      <p className="text-sm">No notifications yet</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-outline-variant/20">
                      {notifications.map((notif) => (
                        <div
                          key={notif.id}
                          onClick={() => markAsRead(notif.id)}
                          className={`p-4 cursor-pointer transition-colors ${
                            !notif.is_read ? 'bg-primary-fixed/20 hover:bg-primary-fixed/30' : 'hover:bg-surface-container'
                          }`}
                        >
                          <p className="text-sm font-semibold text-on-surface line-clamp-2">{notif.message}</p>
                          <p className="text-xs text-on-surface-variant mt-1">{new Date(notif.created_at).toLocaleDateString()}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User section (desktop) */}
          {!loading && user ? (
            <>
              {/* Report Button — hidden on mobile */}
              <Link href="/report" className="whitespace-nowrap hidden sm:block">
                <Button variant="primary" size="md">
                  <span className="hidden lg:inline">Report an Issue</span>
                  <span className="lg:hidden">Report</span>
                </Button>
              </Link>

              {/* User Profile Menu */}
              <div className="relative hidden md:block">
                <button
                  onTouchEnd={(e) => { e.preventDefault(); setShowUserMenu(prev => !prev); setShowNotifications(false) }}
                  onClick={() => { setShowUserMenu(prev => !prev); setShowNotifications(false) }}
                  className="flex items-center gap-2 px-2 py-2 text-on-surface hover:bg-surface-container rounded-lg transition-colors"
                >
                  {user.user_metadata?.avatar_url && !avatarError ? (
                    <img src={user.user_metadata.avatar_url} alt={displayName} className="w-8 h-8 rounded-full object-cover" onError={() => setAvatarError(true)} />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-sm font-bold">
                      {avatarLetter}
                    </div>
                  )}
                  <span className="hidden lg:inline text-sm font-medium max-w-[120px] truncate">{displayName}</span>
                  <span className="material-symbols-outlined text-sm">expand_more</span>
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-64 bg-surface-container-lowest rounded-xl shadow-lg border border-outline-variant/20 overflow-hidden z-50">
                    <div className="p-4 border-b border-outline-variant/20 bg-surface-container-low">
                      <p className="font-semibold text-on-surface text-sm">{displayName}</p>
                      <p className="text-xs text-on-surface-variant">{user.email}</p>
                    </div>
                    <div className="p-2 space-y-1">
                      <Link href="/my-reports" onClick={() => setShowUserMenu(false)} className="flex items-center gap-3 px-4 py-2 text-sm text-on-surface hover:bg-surface-container rounded-lg transition-colors">
                        <span className="material-symbols-outlined text-base">dashboard</span>
                        My Reports
                      </Link>
                      <Link href="/my-profile" onClick={() => setShowUserMenu(false)} className="flex items-center gap-3 px-4 py-2 text-sm text-on-surface hover:bg-surface-container rounded-lg transition-colors">
                        <span className="material-symbols-outlined text-base">person</span>
                        Profile
                      </Link>
                      <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-2 text-sm text-on-surface hover:bg-surface-container rounded-lg transition-colors">
                        <span className="material-symbols-outlined text-base">logout</span>
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : !loading && !user ? (
            <div className="hidden md:flex items-center gap-2">
              <Link href="/auth/login"><Button variant="secondary" size="md">Sign In</Button></Link>
              <Link href="/auth/register"><Button variant="primary" size="md">Sign Up</Button></Link>
            </div>
          ) : null}

          {/* Hamburger — mobile only */}
          {/* onTouchEnd + preventDefault: iOS Safari inside backdrop-filter eats first tap;
              touchend fires before the synthetic click, so we handle it there and prevent
              the click from double-firing. onClick handles desktop (no touch events). */}
          <button
            onTouchEnd={(e) => { e.preventDefault(); setShowMobileMenu(prev => !prev) }}
            onClick={() => setShowMobileMenu(prev => !prev)}
            className="md:hidden p-2 text-on-surface hover:bg-surface-container rounded-lg transition-colors"
            aria-label="Toggle menu"
          >
            <span className="material-symbols-outlined">{showMobileMenu ? 'close' : 'menu'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {showMobileMenu && (
        <div className="md:hidden bg-surface-container-lowest border-t border-outline-variant/20 shadow-lg">
          {/* Nav Links */}
          <div className="px-4 py-2 space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setShowMobileMenu(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  isActive(link.href)
                    ? 'bg-primary/10 text-primary font-semibold'
                    : 'text-on-surface hover:bg-surface-container'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Divider */}
          <div className="h-px bg-outline-variant/20 mx-4" />

          {/* User section or auth */}
          <div className="px-4 py-3 space-y-1">
            {user ? (
              <>
                {/* User info */}
                <div className="flex items-center gap-3 px-4 py-3">
                  {user.user_metadata?.avatar_url && !avatarError ? (
                    <img src={user.user_metadata.avatar_url} alt={displayName} className="w-10 h-10 rounded-full object-cover" onError={() => setAvatarError(true)} />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white font-bold">
                      {avatarLetter}
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-semibold text-on-surface">{displayName}</p>
                    <p className="text-xs text-on-surface-variant">{user.email}</p>
                  </div>
                </div>
                <Link href="/report" onClick={() => setShowMobileMenu(false)} className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-white bg-primary hover:bg-primary/90 transition-colors">
                  <span className="material-symbols-outlined text-base">add_circle</span>
                  Report an Issue
                </Link>
                <Link href="/my-reports" onClick={() => setShowMobileMenu(false)} className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-on-surface hover:bg-surface-container transition-colors">
                  <span className="material-symbols-outlined text-base">dashboard</span>
                  My Reports
                </Link>
                <Link href="/my-profile" onClick={() => setShowMobileMenu(false)} className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-on-surface hover:bg-surface-container transition-colors">
                  <span className="material-symbols-outlined text-base">person</span>
                  My Profile
                </Link>
                <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-error hover:bg-error-container/20 transition-colors">
                  <span className="material-symbols-outlined text-base">logout</span>
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link href="/auth/login" onClick={() => setShowMobileMenu(false)} className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-bold text-on-surface bg-surface-container hover:bg-surface-container-high transition-colors">
                  Sign In
                </Link>
                <Link href="/auth/register" onClick={() => setShowMobileMenu(false)} className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-bold text-white bg-primary hover:bg-primary/90 transition-colors">
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  )
}
