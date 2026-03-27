'use client'

export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { Navbar, Footer } from '../components/shared'
import { Button, Card } from '../components/ui'

export default function AboutPage() {
  return (
    <div className="page-wrapper min-h-screen bg-surface flex flex-col">
      <Navbar />

      <main className="pt-24 pb-20 px-4 md:px-8 max-w-7xl mx-auto flex-1 w-full min-w-0">
        {/* Back Navigation */}
        <div className="mb-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-primary hover:text-primary-dark transition-colors"
          >
            <span className="material-symbols-outlined">arrow_back</span>
            <span className="text-body-md font-semibold">Back to Dashboard</span>
          </Link>
        </div>

        {/* Hero Section */}
        <section className="mb-20 py-12">
          <div className="bg-gradient-to-br from-primary to-primary-container rounded-lg p-8 md:p-12 lg:p-16 text-white">
            <h1 className="text-display-lg font-manrope font-bold mb-4">
              About Civic
            </h1>
            <p className="text-title-md max-w-2xl opacity-90">
              Empowering communities to create meaningful change through transparent civic reporting and real-time issue tracking.
            </p>
          </div>
        </section>

        {/* Mission Section */}
        <section className="mb-20">
          <h2 className="text-headline-lg font-bold text-on-surface mb-8 text-center">
            Our Mission
          </h2>
          <Card variant="elevated" padding="lg" className="bg-gradient-to-br from-primary/5 to-secondary/5">
            <p className="text-body-lg text-on-surface leading-relaxed">
              Civic is built on the belief that citizens should have a direct voice in improving their communities.
              We bridge the gap between community members and local authorities, making civic issue reporting transparent,
              accountable, and impactful. By aggregating citizen reports, tracking resolution progress, and celebrating
              community contributions, we foster a culture of civic engagement and municipal accountability.
            </p>
          </Card>
        </section>

        {/* Core Values */}
        <section className="mb-20">
          <h2 className="text-headline-lg font-bold text-on-surface mb-12 text-center">
            Our Values
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: 'visibility',
                title: 'Transparency',
                description: 'Every issue is tracked in real-time. No hidden agendas, only facts.',
              },
              {
                icon: 'how_to_vote',
                title: 'Accountability',
                description: 'Authorities are held accountable through community oversight and public tracking.',
              },
              {
                icon: 'groups',
                title: 'Community First',
                description: 'Your voice matters. Every report creates positive change in your neighborhood.',
              },
              {
                icon: 'trending_up',
                title: 'Impact Driven',
                description: 'We measure success by issues resolved and communities empowered.',
              },
            ].map((value, idx) => (
              <Card key={idx} variant="elevated" padding="lg">
                <div className="flex flex-col items-center text-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-primary bg-opacity-10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-primary text-2xl">
                      {value.icon}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-title-md font-bold text-on-surface mb-2">
                      {value.title}
                    </h3>
                    <p className="text-body-sm text-on-surface-variant">
                      {value.description}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section className="mb-20">
          <h2 className="text-headline-lg font-bold text-on-surface mb-12 text-center">
            How Civic Works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                number: '1',
                title: 'Report Issues',
                description:
                  'Submit issues with photos, location, and details about civic problems in your area.',
              },
              {
                number: '2',
                title: 'Track Progress',
                description:
                  'Monitor resolution in real-time as authorities update status and timeline.',
              },
              {
                number: '3',
                title: 'Celebrate Impact',
                description:
                  'Earn recognition for your contributions to community improvement.',
              },
            ].map((step, idx) => (
              <Card key={idx} variant="elevated" padding="lg" className="relative">
                <div className="mb-6">
                  <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-white font-bold text-title-lg">
                    {step.number}
                  </div>
                </div>
                <h3 className="text-title-md font-bold text-on-surface mb-3">
                  {step.title}
                </h3>
                <p className="text-body-md text-on-surface-variant">
                  {step.description}
                </p>
              </Card>
            ))}
          </div>
        </section>

        {/* Features Highlight */}
        <section className="mb-20">
          <h2 className="text-headline-lg font-bold text-on-surface mb-12 text-center">
            Key Features
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[
              {
                icon: 'location_on',
                title: 'GPS-Enabled Reporting',
                description:
                  'Automatically detect location or manually select on map for precise issue placement.',
              },
              {
                icon: 'smart_toy',
                title: 'Smart Duplicate Detection',
                description:
                  'AI-powered system prevents duplicate reports and consolidates community voice.',
              },
              {
                icon: 'notifications_active',
                title: 'Real-Time Updates',
                description:
                  'Get notified instantly when statuses change or authorities respond.',
              },
              {
                icon: 'assessment',
                title: 'Impact Analytics',
                description:
                  'Track your contribution score and see your influence on community improvement.',
              },
              {
                icon: 'category',
                title: 'Smart Categorization',
                description:
                  'Issues are automatically routed to the right departments for faster resolution.',
              },
              {
                icon: 'security',
                title: 'Community Safety',
                description:
                  'Report issues anonymously if needed, with full privacy protection.',
              },
            ].map((feature, idx) => (
              <Card key={idx} variant="default" padding="lg">
                <div className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <span className="material-symbols-outlined text-primary">
                        {feature.icon}
                      </span>
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-title-sm font-bold text-on-surface mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-body-sm text-on-surface-variant">
                      {feature.description}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* Statistics */}
        <section className="mb-20">
          <div className="bg-gradient-to-r from-primary to-secondary rounded-lg p-8 md:p-12 lg:p-16 text-white">
            <h2 className="text-headline-lg font-bold mb-12 text-center">
              Community Impact
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              {[
                { number: '45,000+', label: 'Active Citizens' },
                { number: '12,000+', label: 'Issues Reported' },
                { number: '8,500+', label: 'Issues Resolved' },
                { number: '95%', label: 'Citizen Satisfaction' },
              ].map((stat, idx) => (
                <div key={idx}>
                  <p className="text-display-md font-bold mb-2">{stat.number}</p>
                  <p className="text-title-sm opacity-90">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Call to Action */}
        <section className="mb-20 text-center">
          <h2 className="text-headline-lg font-bold text-on-surface mb-6">
            Ready to Make a Difference?
          </h2>
          <p className="text-body-lg text-on-surface-variant mb-8 max-w-2xl mx-auto">
            Join thousands of citizens already improving their communities through Civic.
          </p>
          <div className="flex flex-col md:flex-row gap-4 justify-center">
            <Link href="/report">
              <Button variant="primary" size="lg">
                Report an Issue
              </Button>
            </Link>
            <Link href="/feed">
              <Button variant="secondary" size="lg">
                View Community Feed
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
