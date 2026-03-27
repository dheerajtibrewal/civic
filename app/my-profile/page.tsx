'use client'

export const dynamic = 'force-dynamic'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Navbar, Footer } from '../components/shared'
import { BackButton } from '../components/ui'
import { createClient } from '@/lib/supabase/client'

export default function MyProfilePage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [avatarError, setAvatarError] = useState(false)
  const [issueCount, setIssueCount] = useState(0)
  const [formData, setFormData] = useState({
    full_name: '',
    bio: '',
  })

  useEffect(() => {
    const fetchUserData = async () => {
      const supabase = createClient()
      const { data: { session } } = await supabase.auth.getSession()

      if (!session) {
        router.push('/auth/login')
        return
      }

      setUser(session.user)

      // Fetch profile data (maybeSingle avoids 406 when row doesn't exist)
      let { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .maybeSingle()

      // Auto-create profile if missing (e.g. Google OAuth users)
      if (!profileData) {
        const displayName =
          session.user.user_metadata?.full_name ||
          session.user.user_metadata?.name ||
          session.user.email?.split('@')[0] ||
          'User'

        const { data: created } = await supabase
          .from('profiles')
          .upsert({ id: session.user.id, display_name: displayName })
          .select()
          .maybeSingle()

        profileData = created
      }

      if (profileData) {
        setProfile(profileData)
        setFormData({
          full_name: profileData.display_name || '',
          bio: profileData.bio || '',
        })
      }

      // Count actual issues submitted — profiles.issues_created has no update trigger
      const { count } = await supabase
        .from('issues')
        .select('id', { count: 'exact', head: true })
        .eq('submitted_by', session.user.id)
      setIssueCount(count ?? 0)

      setLoading(false)
    }

    fetchUserData()
  }, [router])

  const handleSave = async () => {
    if (!user) return

    const supabase = createClient()
    const { error } = await supabase
      .from('profiles')
      .update({
        display_name: formData.full_name,
        bio: formData.bio,
      })
      .eq('id', user.id)

    if (!error) {
      setProfile({
        ...profile,
        display_name: formData.full_name,
        bio: formData.bio,
      })
      setEditing(false)
      alert('Profile updated successfully!')
    } else {
      alert('Error updating profile: ' + error.message)
    }
  }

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

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <Navbar />

      <main className="pt-24 pb-20 px-4 md:px-8 max-w-3xl mx-auto flex-1 w-full min-w-0">
        {/* Back Navigation */}
        <BackButton />

        {/* Header */}
        <div className="mb-12">
          <h1 className="font-manrope font-bold text-4xl text-on-surface tracking-tight mb-2">
            My Profile
          </h1>
          <p className="text-on-surface-variant">
            View and manage your Civic account
          </p>
        </div>

        {/* Profile Card */}
        <div className="space-y-8">
          {/* User Info Section */}
          <div className="bg-surface-container-lowest p-8 rounded-xl shadow-[0px_20px_40px_rgba(25,28,30,0.06)]">
            <div className="flex items-start gap-6">
              {/* Avatar */}
              {user.user_metadata?.avatar_url && !avatarError ? (
                <img
                  src={user.user_metadata.avatar_url}
                  alt="Profile"
                  className="w-24 h-24 rounded-full object-cover flex-shrink-0 border-4 border-surface-container-low"
                  onError={() => setAvatarError(true)}
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary to-primary-container flex items-center justify-center text-white text-4xl font-bold flex-shrink-0">
                  {(user.email?.[0] || 'U').toUpperCase()}
                </div>
              )}

              {/* Info */}
              <div className="flex-1">
                {!editing ? (
                  <>
                    <h2 className="font-manrope font-bold text-2xl text-on-surface mb-1">
                      {profile?.display_name || user.user_metadata?.full_name || 'User'}
                    </h2>
                    <p className="text-on-surface-variant mb-4">{user.email}</p>
                    {profile?.bio && (
                      <p className="text-on-surface text-sm mb-4">{profile.bio}</p>
                    )}
                    <button
                      onClick={() => setEditing(true)}
                      className="px-4 py-2 bg-surface-container-high text-on-surface font-bold rounded-lg hover:bg-surface-container-highest transition-all"
                    >
                      Edit Profile
                    </button>
                  </>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-bold text-on-surface mb-2">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={formData.full_name}
                        onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                        className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-on-surface mb-2">
                        Bio
                      </label>
                      <textarea
                        value={formData.bio}
                        onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                        rows={3}
                        className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none transition-all resize-none"
                        placeholder="Tell others about yourself..."
                      />
                    </div>

                    <div className="flex gap-3">
                      <button
                        onClick={handleSave}
                        className="px-4 py-2 bg-primary text-white font-bold rounded-lg hover:bg-primary-container transition-all"
                      >
                        Save Changes
                      </button>
                      <button
                        onClick={() => {
                          setEditing(false)
                          setFormData({
                            full_name: profile?.display_name || '',
                            bio: profile?.bio || '',
                          })
                        }}
                        className="px-4 py-2 bg-surface-container-high text-on-surface font-bold rounded-lg hover:bg-surface-container-highest transition-all"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Stats Section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Issues Reported */}
            <div className="bg-surface-container-lowest p-6 rounded-xl shadow-[0px_20px_40px_rgba(25,28,30,0.06)]">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-primary-fixed flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary">report</span>
                </div>
                <div>
                  <p className="text-sm text-on-surface-variant">Issues Reported</p>
                  <p className="font-bold text-2xl text-on-surface">
                    {issueCount}
                  </p>
                </div>
              </div>
            </div>

            {/* Reputation Score */}
            <div className="bg-surface-container-lowest p-6 rounded-xl shadow-[0px_20px_40px_rgba(25,28,30,0.06)]">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-secondary-fixed flex items-center justify-center">
                  <span className="material-symbols-outlined text-secondary">star</span>
                </div>
                <div>
                  <p className="text-sm text-on-surface-variant">Reputation</p>
                  <p className="font-bold text-2xl text-on-surface">
                    {profile?.reputation_score || 0}
                  </p>
                </div>
              </div>
            </div>

            {/* Member Since */}
            <div className="bg-surface-container-lowest p-6 rounded-xl shadow-[0px_20px_40px_rgba(25,28,30,0.06)]">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-tertiary-fixed flex items-center justify-center">
                  <span className="material-symbols-outlined text-tertiary">calendar_month</span>
                </div>
                <div>
                  <p className="text-sm text-on-surface-variant">Member Since</p>
                  <p className="font-bold text-sm text-on-surface">
                    {user.created_at ? new Date(user.created_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                    }) : 'Today'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Account Settings Section */}
          <div className="bg-surface-container-lowest p-8 rounded-xl shadow-[0px_20px_40px_rgba(25,28,30,0.06)]">
            <h3 className="font-bold text-lg text-on-surface mb-6">Account Settings</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-surface-container-high rounded-lg">
                <div>
                  <p className="font-semibold text-on-surface">Email Address</p>
                  <p className="text-sm text-on-surface-variant">{user.email}</p>
                </div>
                <span className="material-symbols-outlined text-secondary">verified</span>
              </div>

              <div className="flex items-center justify-between p-4 bg-surface-container-high rounded-lg">
                <div>
                  <p className="font-semibold text-on-surface">Two-Factor Authentication</p>
                  <p className="text-sm text-on-surface-variant">Not enabled</p>
                </div>
                <button className="px-3 py-1.5 text-sm bg-surface-container text-on-surface rounded-lg hover:bg-surface-container-low transition-all">
                  Enable
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
