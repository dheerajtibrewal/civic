'use client'

export const dynamic = 'force-dynamic'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import nextDynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { Navbar, Footer } from '../components/shared'
import { BackButton } from '../components/ui'
import { createClient } from '@/lib/supabase/client'

// Maps form category label → DB category_id (matches seeded categories)
const CATEGORY_MAP: Record<string, number> = {
  'Road Maintenance (Potholes, Signage)': 1,
  'Sanitation & Waste': 2,
  'Public Safety': 3,
  'Parks & Recreation': 4,
  'Graffiti & Vandalism': 5,
}

// Dynamic import — Leaflet requires the browser DOM, cannot run on server
const LocationMap = nextDynamic(() => import('../components/ui/LocationMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-surface-container">
      <div className="text-center">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
        <p className="text-on-surface-variant text-sm">Loading map...</p>
      </div>
    </div>
  ),
})

type Step = 1 | 2 | 3

interface UploadedFile {
  id: string
  name: string
  preview: string
  file: File
}

// Default coords: central London (fallback if geolocation denied)
const DEFAULT_COORDS: [number, number] = [51.505, -0.09]

export default function ReportIssue() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState<Step>(1)
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([])
  const [address, setAddress] = useState('')
  const [addressInput, setAddressInput] = useState('')
  const [coords, setCoords] = useState<[number, number]>(DEFAULT_COORDS)
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('Road Maintenance (Potholes, Signage)')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<'low' | 'medium' | 'high' | 'emergency'>('medium')
  const [isAnonymous, setIsAnonymous] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dragActive, setDragActive] = useState(false)

  // Auto-detect location when user reaches step 2
  useEffect(() => {
    if (currentStep === 2) {
      setLocating(true)
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude
          const lng = pos.coords.longitude
          setCoords([lat, lng])
          // Reverse geocode to get a human-readable address
          try {
            const res = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
              { headers: { 'Accept-Language': 'en' } }
            )
            const data = await res.json()
            if (data.display_name) {
              setAddress(data.display_name)
              setAddressInput(data.display_name)
            }
          } catch {/* ignore reverse geocode failure */}
          setLocating(false)
        },
        () => {
          setLocationError('Location access denied. Please enter address manually.')
          setLocating(false)
        },
        { timeout: 15000, maximumAge: 60000, enableHighAccuracy: false }
      )
    }
  }, [currentStep])

  // Search address using Nominatim when user presses Enter or clicks search
  const searchAddress = useCallback(async () => {
    if (!addressInput.trim()) return
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(addressInput)}&limit=1`,
        { headers: { 'Accept-Language': 'en' } }
      )
      const data = await res.json()
      if (data.length > 0) {
        const lat = parseFloat(data[0].lat)
        const lng = parseFloat(data[0].lon)
        setCoords([lat, lng])
        setAddress(data[0].display_name)
        setAddressInput(data[0].display_name)
        setLocationError('')
      } else {
        setLocationError('Address not found. Try a more specific query.')
      }
    } catch {
      setLocationError('Search failed. Please try again.')
    }
  }, [addressInput])

  // When user clicks on the map, reverse geocode that point
  const handleMapClick = useCallback(async (lat: number, lng: number) => {
    setCoords([lat, lng])
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
        { headers: { 'Accept-Language': 'en' } }
      )
      const data = await res.json()
      if (data.display_name) {
        setAddress(data.display_name)
        setAddressInput(data.display_name)
      }
    } catch {/* ignore */}
  }, [])

  // Calculate step progress percentage
  const stepProgress = (currentStep / 3) * 100

  // Handle file upload
  const handleFiles = (files: FileList) => {
    setUploadError('')
    Array.from(files).forEach((file) => {
      // Validate file size (Max 25MB)
      if (file.size > 25 * 1024 * 1024) {
        setUploadError('File size exceeds 25MB. Please choose a smaller file.')
        return
      }

      // Validate file type — check MIME type OR fallback to extension for iOS compatibility
      const validTypes = ['image/jpeg', 'image/png', 'video/mp4', 'image/jpg']
      const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
      const validExts = ['jpg', 'jpeg', 'png', 'mp4']
      if (!validTypes.includes(file.type) && !validExts.includes(ext)) {
        setUploadError('Only JPEG, PNG, and MP4 files are allowed.')
        return
      }

      // Create preview
      const reader = new FileReader()
      reader.onload = (e) => {
        const newFile: UploadedFile = {
          id: Date.now().toString(),
          name: file.name,
          preview: e.target?.result as string,
          file,
        }
        setUploadedFiles((prev) => [...prev, newFile])
      }
      reader.readAsDataURL(file)
    })
  }

  // Handle drag and drop
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    handleFiles(e.dataTransfer.files)
  }

  // Remove file
  const removeFile = (id: string) => {
    setUploadedFiles((prev) => prev.filter((f) => f.id !== id))
  }

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validation
    if (currentStep === 1 && uploadedFiles.length === 0) {
      alert('Please upload at least one file')
      return
    }

    if (currentStep === 2 && !address) {
      alert('Please enter an address')
      return
    }

    if (currentStep === 3) {
      if (!title.trim()) {
        setSubmitError('Please provide a title for the issue.')
        return
      }
      if (!description.trim()) {
        setSubmitError('Please provide a description.')
        return
      }

      setSubmitError('')
      setIsSubmitting(true)
      try {
        const supabase = createClient()

        // Ensure user is logged in
        const { data: { session } } = await supabase.auth.getSession()
        if (!session) {
          setIsSubmitting(false)
          router.push('/auth/login')
          return
        }

        // Insert issue — geometry passed as WKT (PostGIS accepts this via PostgREST)
        const { data: newIssue, error } = await supabase
          .from('issues')
          .insert({
            title: title.trim(),
            description: description.trim(),
            category_id: CATEGORY_MAP[category] ?? 1,
            submitted_by: session.user.id,
            status: 'open',
            priority_level: priority,
            is_anonymous: isAnonymous,
            // POINT(longitude latitude) — PostGIS WKT format
            location: `SRID=4326;POINT(${coords[1]} ${coords[0]})`,
          })
          .select('id')
          .single()

        if (error) {
          setSubmitError('Failed to submit: ' + error.message)
          return
        }

        // Upload files to Supabase Storage (non-blocking — fails silently if bucket not ready)
        for (const uploadedFile of uploadedFiles) {
          const ext = uploadedFile.file.name.split('.').pop() ?? 'jpg'
          const filePath = `${newIssue.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
          const { error: uploadError } = await supabase.storage
            .from('issue-media')
            .upload(filePath, uploadedFile.file, { contentType: uploadedFile.file.type })
          if (!uploadError) {
            const { data: { publicUrl } } = supabase.storage
              .from('issue-media')
              .getPublicUrl(filePath)
            await supabase.from('media').insert({
              issue_id: newIssue.id,
              file_url: publicUrl,
              media_type: uploadedFile.file.type.startsWith('video/') ? 'video' : 'image',
            })
          }
        }

        // Redirect to tracking page — pass coords so the map can render immediately
        router.push(`/tracking/${newIssue.id}?lat=${coords[0]}&lng=${coords[1]}`)
      } catch (err) {
        setSubmitError('Unexpected error. Please try again.')
      } finally {
        setIsSubmitting(false)
      }
      return
    }

    // Move to next step
    if (currentStep < 3) {
      setCurrentStep((prev) => (prev + 1) as Step)
    }
  }

  // Step titles
  const stepTitles = {
    1: 'Evidence Upload',
    2: 'Add Location',
    3: 'Describe the Issue',
  }

  const stepHeadings = {
    1: 'Upload Photo or Video',
    2: 'Add Location',
    3: 'Describe the Issue',
  }

  return (
    <div className="page-wrapper min-h-screen bg-surface flex flex-col">
      <Navbar />

      <main className="pt-24 pb-20 px-4 md:px-8 max-w-5xl mx-auto flex-1 w-full min-w-0">
        {/* Back Navigation */}
        <BackButton />

        {/* Header & Progress */}
        <header className="mb-12 text-center md:text-left flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div>
            <h1 className="font-manrope font-bold text-4xl text-on-surface tracking-tight mb-2">
              Report an Issue
            </h1>
            <p className="text-on-surface-variant max-w-md">
              Your contribution helps us build a better city. Follow the steps below to notify the relevant departments.
            </p>
          </div>

          {/* Step Progress Indicator */}
          <div className="flex items-center gap-4 bg-surface-container-low p-4 rounded-xl">
            <div className="relative w-16 h-16">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  fill="transparent"
                  stroke="currentColor"
                  strokeWidth="6"
                  className="text-secondary-container"
                />
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  fill="transparent"
                  stroke="currentColor"
                  strokeWidth="6"
                  strokeDasharray={Math.PI * 2 * 28}
                  strokeDashoffset={Math.PI * 2 * 28 - (stepProgress / 100) * Math.PI * 2 * 28}
                  className="text-primary transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="font-manrope font-bold text-sm text-on-surface">
                  {Math.round(stepProgress)}%
                </span>
              </div>
            </div>
            <div className="text-left">
              <p className="text-xs font-bold uppercase tracking-wider text-secondary">
                Step {currentStep} of 3
              </p>
              <p className="font-bold text-on-surface">{stepTitles[currentStep]}</p>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Form Section */}
          <div className="lg:col-span-8 space-y-8">
            <form onSubmit={handleSubmit}>
              {/* Step 1: Upload */}
              {currentStep === 1 && (
                <section className="bg-surface-container-lowest p-5 md:p-8 rounded-xl shadow-[0px_20px_40px_rgba(25,28,30,0.06)]">
                  <div className="flex items-center gap-3 mb-6">
                    <span className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-bold text-sm">
                      1
                    </span>
                    <h2 className="font-manrope font-bold text-xl">{stepHeadings[1]}</h2>
                  </div>

                  {/* Drag and Drop Area — also tappable on mobile */}
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                    className={`border-2 border-dashed rounded-xl p-8 md:p-12 text-center group cursor-pointer transition-all duration-200 ${
                      dragActive
                        ? 'border-primary bg-primary-fixed'
                        : 'border-outline-variant bg-surface-container-low hover:border-primary active:border-primary active:bg-primary-fixed/50'
                    }`}
                  >
                    <div className="mb-4">
                      <span className="material-symbols-outlined text-5xl text-outline group-hover:text-primary transition-colors">
                        cloud_upload
                      </span>
                    </div>
                    <p className="font-manrope font-bold text-lg mb-1">Tap to upload a photo or video</p>
                    <p className="text-on-surface-variant text-sm mb-6 hidden sm:block">Or drag and drop · JPEG, PNG, MP4 · Max 25MB</p>
                    <p className="text-on-surface-variant text-xs mb-4 sm:hidden">JPEG, PNG, or MP4 · Max 25MB</p>
                    <span
                      className="inline-block px-6 py-2.5 bg-surface-container-high text-on-surface font-bold rounded-lg pointer-events-none"
                    >
                      Choose File
                    </span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,video/mp4,image/*"
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => e.target.files && handleFiles(e.target.files)}
                      className="hidden"
                    />
                  </div>

                  {/* Upload error */}
                  {uploadError && (
                    <p className="mt-3 text-sm text-error flex items-center gap-1">
                      <span className="material-symbols-outlined text-sm">error</span>
                      {uploadError}
                    </p>
                  )}

                  {/* File Previews */}
                  {uploadedFiles.length > 0 && (
                    <div className="mt-6 flex gap-4 overflow-x-auto pb-2">
                      {uploadedFiles.map((file) => (
                        <div
                          key={file.id}
                          className="relative min-w-[100px] h-24 rounded-lg bg-surface-variant overflow-hidden group flex-shrink-0"
                        >
                          <img
                            src={file.preview}
                            alt={file.name}
                            className="w-full h-full object-cover"
                          />
                          {/* Remove button — always visible on mobile, hover only on desktop */}
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); removeFile(file.id) }}
                            className="absolute top-1 right-1 bg-on-surface/80 text-surface p-1 rounded-full text-xs opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                          >
                            <span className="material-symbols-outlined text-sm">close</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* Step 2: Location */}
              {currentStep === 2 && (
                <section className="bg-surface-container-lowest p-5 md:p-8 rounded-xl shadow-[0px_20px_40px_rgba(25,28,30,0.06)]">
                  <div className="flex items-center gap-3 mb-6">
                    <span className="w-8 h-8 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center font-bold text-sm">
                      2
                    </span>
                    <h2 className="font-manrope font-bold text-xl">{stepHeadings[2]}</h2>
                  </div>

                  {/* Live Map */}
                  <div className="relative rounded-xl overflow-hidden h-[240px] sm:h-[300px] mb-4">
                    <LocationMap position={coords} onPositionChange={handleMapClick} />
                    {/* Status overlay */}
                    {locating && (
                      <div className="absolute bottom-4 left-4 right-4 bg-surface-container-lowest/90 backdrop-blur-md p-3 rounded-lg flex items-center gap-3 z-[1000]">
                        <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin flex-shrink-0" />
                        <span className="text-sm font-medium text-on-surface">Detecting your current location...</span>
                      </div>
                    )}
                    {!locating && address && (
                      <div className="absolute bottom-4 left-4 right-4 bg-surface-container-lowest/90 backdrop-blur-md p-3 rounded-lg flex items-center gap-2 z-[1000]">
                        <span className="material-symbols-outlined text-primary text-base flex-shrink-0">location_on</span>
                        <span className="text-xs text-on-surface truncate">{address}</span>
                      </div>
                    )}
                  </div>

                  <p className="text-xs text-on-surface-variant mb-3 flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm">touch_app</span>
                    Tap anywhere on the map to pin the exact location, or search below.
                  </p>

                  {/* Address Search */}
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline">search</span>
                      <input
                        type="text"
                        placeholder="Search address..."
                        value={addressInput}
                        onChange={(e) => setAddressInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && searchAddress()}
                        className="w-full pl-12 pr-4 py-3 bg-surface-container-low border-none rounded-lg focus:ring-2 focus:ring-primary/20 focus:bg-surface-container-lowest transition-all outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={searchAddress}
                      className="px-4 py-3 bg-primary text-white font-bold rounded-lg hover:bg-primary/90 transition-colors flex-shrink-0"
                    >
                      Search
                    </button>
                  </div>

                  {locationError && (
                    <p className="mt-2 text-sm text-error flex items-center gap-1">
                      <span className="material-symbols-outlined text-sm">error</span>
                      {locationError}
                    </p>
                  )}
                </section>
              )}

              {/* Step 3: Details */}
              {currentStep === 3 && (
                <section className="bg-surface-container-lowest p-5 md:p-8 rounded-xl shadow-[0px_20px_40px_rgba(25,28,30,0.06)]">
                  <div className="flex items-center gap-3 mb-6">
                    <span className="w-8 h-8 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center font-bold text-sm">
                      3
                    </span>
                    <h2 className="font-manrope font-bold text-xl">{stepHeadings[3]}</h2>
                  </div>

                  <div className="space-y-6">
                    {/* Title Input */}
                    <div>
                      <label className="block text-sm font-bold text-on-surface-variant mb-2 ml-1">
                        Issue Title
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Large pothole on Main St near bus stop"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full p-3 bg-surface-container-low border-none rounded-lg focus:ring-2 focus:ring-primary/20 focus:bg-surface-container-lowest transition-all outline-none"
                      />
                    </div>

                    {/* Category Select */}
                    <div>
                      <label className="block text-sm font-bold text-on-surface-variant mb-2 ml-1">
                        Category
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full p-3 bg-surface-container-low border-none rounded-lg focus:ring-2 focus:ring-primary/20 focus:bg-surface-container-lowest transition-all appearance-none cursor-pointer outline-none"
                      >
                        <option>Road Maintenance (Potholes, Signage)</option>
                        <option>Sanitation &amp; Waste</option>
                        <option>Public Safety</option>
                        <option>Parks &amp; Recreation</option>
                        <option>Graffiti &amp; Vandalism</option>
                      </select>
                    </div>

                    {/* Priority Selector */}
                    <div>
                      <label className="block text-sm font-bold text-on-surface-variant mb-3 ml-1">
                        Priority Level
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {([
                          { value: 'low',       label: 'Low',       icon: 'arrow_downward', desc: 'Minor inconvenience',    active: 'bg-secondary text-white',         idle: 'bg-surface-container-low text-secondary border-2 border-transparent hover:border-secondary/40' },
                          { value: 'medium',    label: 'Medium',    icon: 'remove',         desc: 'Needs attention',        active: 'bg-primary text-white',           idle: 'bg-surface-container-low text-primary border-2 border-transparent hover:border-primary/40' },
                          { value: 'high',      label: 'High',      icon: 'arrow_upward',   desc: 'Urgent repair needed',   active: 'bg-tertiary text-white',          idle: 'bg-surface-container-low text-tertiary border-2 border-transparent hover:border-tertiary/40' },
                          { value: 'emergency', label: 'Emergency', icon: 'warning',        desc: 'Immediate safety risk',  active: 'bg-error text-white',             idle: 'bg-surface-container-low text-error border-2 border-transparent hover:border-error/40' },
                        ] as const).map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setPriority(opt.value)}
                            className={`flex flex-col items-center gap-1.5 p-3 rounded-xl transition-all text-center ${
                              priority === opt.value ? opt.active : opt.idle
                            }`}
                          >
                            <span className="material-symbols-outlined text-2xl">{opt.icon}</span>
                            <span className="font-bold text-sm leading-none">{opt.label}</span>
                            <span className={`text-xs leading-tight ${priority === opt.value ? 'opacity-80' : 'opacity-60'}`}>
                              {opt.desc}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Description Textarea */}
                    <div>
                      <label className="block text-sm font-bold text-on-surface-variant mb-2 ml-1">
                        Detailed Description
                      </label>
                      <textarea
                        placeholder="Please provide specifics like urgency or potential hazards..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows={4}
                        className="w-full p-4 bg-surface-container-low border-none rounded-lg focus:ring-2 focus:ring-primary/20 focus:bg-surface-container-lowest transition-all resize-none outline-none"
                      />
                    </div>

                    {/* Anonymous Toggle */}
                    <div className="flex items-center justify-between p-4 bg-surface-container-low rounded-lg">
                      <div className="flex items-center gap-3">
                        <span className="material-symbols-outlined text-on-surface-variant">
                          {isAnonymous ? 'visibility_off' : 'visibility'}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-on-surface">Submit anonymously</p>
                          <p className="text-xs text-on-surface-variant">Your name will be hidden on the community feed</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsAnonymous((v) => !v)}
                        className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${
                          isAnonymous ? 'bg-primary' : 'bg-surface-container-highest'
                        }`}
                        aria-label="Toggle anonymous submission"
                      >
                        <span
                          className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                            isAnonymous ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {/* Submit error */}
              {submitError && (
                <p className="text-sm text-error flex items-center gap-1 px-1">
                  <span className="material-symbols-outlined text-sm">error</span>
                  {submitError}
                </p>
              )}

              {/* Submit/Next Button */}
              <div className="flex flex-col gap-4 py-6 border-t border-outline-variant/15">
                <div className="flex items-center gap-3 text-on-surface-variant">
                  <span className="material-symbols-outlined text-secondary flex-shrink-0">
                    {currentStep === 3 && isAnonymous ? 'visibility_off' : 'visibility'}
                  </span>
                  <span className="text-sm">
                    {currentStep === 3 && isAnonymous
                      ? 'Submitting anonymously — your name will be hidden.'
                      : 'This report will be public and trackable by the community.'}
                  </span>
                </div>
                <div className="flex gap-3">
                  {currentStep > 1 && (
                    <button
                      type="button"
                      onClick={() => setCurrentStep((prev) => (prev - 1) as Step)}
                      className="px-6 py-4 bg-surface-container-high text-on-surface font-bold rounded-xl hover:bg-surface-container-highest transition-all flex-shrink-0"
                    >
                      Back
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 py-4 bg-gradient-to-br from-primary to-primary-container text-white font-manrope font-bold text-base md:text-lg rounded-xl shadow-lg hover:shadow-primary/20 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 min-h-[56px]"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin flex-shrink-0" />
                        Submitting...
                      </>
                    ) : currentStep === 3 ? (
                      <>
                        Submit &amp; Notify Departments
                        <span className="material-symbols-outlined text-xl">send</span>
                      </>
                    ) : (
                      <>
                        Next Step
                        <span className="material-symbols-outlined text-xl">arrow_forward</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* Sidebar */}
          <aside className="lg:col-span-4 space-y-6">
            {/* Why report? Card */}
            <div className="bg-surface-container-low p-6 rounded-xl space-y-4">
              <h3 className="font-manrope font-bold text-lg text-primary flex items-center gap-2">
                <span className="material-symbols-outlined">info</span>
                Why report?
              </h3>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                Civic connects you directly to the municipal team responsible for your neighborhood. Reporting issues leads to:
              </p>
              <ul className="space-y-3">
                <li className="flex items-start gap-3 text-sm">
                  <span
                    className="material-symbols-outlined text-secondary text-sm mt-0.5"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    check_circle
                  </span>
                  <span>Faster response times from city crews</span>
                </li>
                <li className="flex items-start gap-3 text-sm">
                  <span
                    className="material-symbols-outlined text-secondary text-sm mt-0.5"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    check_circle
                  </span>
                  <span>Transparent tracking of public funds</span>
                </li>
                <li className="flex items-start gap-3 text-sm">
                  <span
                    className="material-symbols-outlined text-secondary text-sm mt-0.5"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    check_circle
                  </span>
                  <span>Increased safety for all citizens</span>
                </li>
              </ul>
            </div>

            {/* Recent Success Card */}
            <div className="bg-tertiary-fixed text-on-tertiary-fixed p-6 rounded-xl">
              <h3 className="font-manrope font-bold text-lg mb-2">Recent Success</h3>
              <p className="text-sm opacity-90 mb-4">
                A pothole reported on 5th Ave was repaired in just 14 hours thanks to community feedback.
              </p>
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2">
                  <div className="w-8 h-8 rounded-full border-2 border-tertiary-fixed bg-surface-container" />
                  <div className="w-8 h-8 rounded-full border-2 border-tertiary-fixed bg-surface-container-high" />
                  <div className="w-8 h-8 rounded-full border-2 border-tertiary-fixed bg-surface-container-highest" />
                </div>
                <span className="text-xs font-bold">128 citizens fixed this today</span>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  )
}
