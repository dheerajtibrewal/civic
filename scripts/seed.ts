import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || ''

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false }
})

const LOCATIONS = [
  { name: 'Borivali East', lat: 19.2183, lng: 72.8522, ward: 'H/West' },
  { name: 'Andheri East', lat: 19.1136, lng: 72.8697, ward: 'K/West' },
  { name: 'Borivali West', lat: 19.2291, lng: 72.8121, ward: 'H/West' },
  { name: 'Andheri West', lat: 19.1245, lng: 72.8263, ward: 'K/West' },
  { name: 'Powai', lat: 19.1059, lng: 72.9046, ward: 'K/East' },
]

const ISSUES_DATA = [
  { title: 'Large pothole on 5th Avenue', description: 'Deep pothole creating hazards.', category_id: 1, severity: 'high' },
  { title: 'Broken streetlight on Main Street', description: 'Non-functional, safety concern.', category_id: 3, severity: 'medium' },
  { title: 'Drainage overflow near market', description: 'Water backing up during rain.', category_id: 2, severity: 'high' },
  { title: 'Park bench damaged', description: 'Broken and unusable.', category_id: 4, severity: 'low' },
  { title: 'Graffiti on community center wall', description: 'Vandalism on outer wall.', category_id: 5, severity: 'low' },
  { title: 'Multiple potholes on highway', description: 'Several large potholes.', category_id: 1, severity: 'critical' },
  { title: 'Overflowing garbage bins', description: 'Waste not collected regularly.', category_id: 2, severity: 'high' },
  { title: 'Fallen tree branch blocking path', description: 'Large branch after storm.', category_id: 4, severity: 'medium' },
]

async function seed() {
  console.log('🌱 Starting CivicPulse seed...')

  try {
    console.log('Creating test users...')
    const users = [
      { email: 'alice@civicpulse.test', password: 'Test123!@#', name: 'Alice Johnson' },
      { email: 'bob@civicpulse.test', password: 'Test123!@#', name: 'Bob Smith' },
      { email: 'carol@civicpulse.test', password: 'Test123!@#', name: 'Carol Davis' },
    ]

    const userIds = []
    for (const user of users) {
      const { data: signupData, error: signupError } = await supabase.auth.admin.createUser({
        email: user.email,
        password: user.password,
        user_metadata: { full_name: user.name },
      })

      if (signupError) {
        console.warn(`User ${user.email} already exists or error`)
      } else if (signupData?.user?.id) {
        userIds.push(signupData.user.id)
        console.log(`✓ Created user: ${user.email}`)
      }
    }

    console.log('Creating issues...')
    for (let i = 0; i < ISSUES_DATA.length; i++) {
      const issue = ISSUES_DATA[i]
      const location = LOCATIONS[i % LOCATIONS.length]
      const userId = userIds[i % userIds.length] || userIds[0]
      const issueId = `issue-${Date.now()}-${i}`

      const { error } = await supabase.from('issues').insert({
        id: issueId,
        title: issue.title,
        description: issue.description,
        category_id: issue.category_id,
        severity: issue.severity,
        status: ['open', 'in_progress', 'resolved'][Math.floor(Math.random() * 3)],
        latitude: location.lat + (Math.random() - 0.5) * 0.01,
        longitude: location.lng + (Math.random() - 0.5) * 0.01,
        address: `${location.name}, Mumbai, India`,
        ward_id: location.ward as any,
        report_count: Math.floor(Math.random() * 15) + 1,
        upvote_count: Math.floor(Math.random() * 50) + 5,
        impact_score: Math.floor(Math.random() * 100) + 10,
        created_by: userId,
      })

      if (!error) {
        console.log(`✓ Created issue: ${issue.title}`)
      }
    }

    console.log('✅ Seed completed!')
    console.log('')
    console.log('Test credentials:')
    users.forEach((user) => {
      console.log(`  ${user.email} / ${user.password}`)
    })
  } catch (error) {
    console.error('❌ Seed failed:', error)
    process.exit(1)
  }
}

seed()
