import React from 'react'
import Link from 'next/link'

export const Footer: React.FC = () => {
  return (
    <footer className="bg-surface-container-low border-t border-outline-variant/15">
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          {/* About */}
          <div>
            <h4 className="text-title-sm font-manrope font-semibold text-on-surface mb-4">
              Civic
            </h4>
            <p className="text-body-sm text-on-surface-variant">
              The Digital Town Hall.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-title-sm font-manrope font-semibold text-on-surface mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/"
                  className="text-body-sm text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  Dashboard
                </Link>
              </li>
              <li>
                <Link
                  href="/report"
                  className="text-body-sm text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  Reports
                </Link>
              </li>
              <li>
                <Link
                  href="/"
                  className="text-body-sm text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  Community
                </Link>
              </li>
              <li>
                <Link
                  href="/"
                  className="text-body-sm text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  About
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="text-title-sm font-manrope font-semibold text-on-surface mb-4">
              Support
            </h4>
            <ul className="space-y-2">
              <li>
                <a
                  href="mailto:support@civicpulse.local"
                  className="text-body-sm text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  Contact Support
                </a>
              </li>
              <li>
                <a
                  href="#"
                  className="text-body-sm text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  Accessibility
                </a>
              </li>
              <li>
                <a
                  href="#"
                  className="text-body-sm text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="text-title-sm font-manrope font-semibold text-on-surface mb-4">
              Legal
            </h4>
            <ul className="space-y-2">
              <li>
                <a
                  href="#"
                  className="text-body-sm text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  Privacy Policy
                </a>
              </li>
              <li>
                <a
                  href="#"
                  className="text-body-sm text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  Terms of Service
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-outline-variant/15 pt-8 text-center">
          <p className="text-body-sm text-on-surface-variant">
            © 2024 Civic. The Digital Town Hall.
          </p>
        </div>
      </div>
    </footer>
  )
}
