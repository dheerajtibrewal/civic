import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key-for-build',
    {
      cookies: {
        getAll() {
          if (typeof document === 'undefined') return []
          return document.cookie.split('; ').map((cookie) => {
            const [name, value] = cookie.split('=')
            if (!name) return null
            return {
              name: name.trim(),
              value: value ? decodeURIComponent(value) : '',
            }
          }).filter(Boolean) as any[]
        },
        setAll(cookiesToSet) {
          if (typeof document === 'undefined') return
          cookiesToSet.forEach(({ name, value, options }) => {
            let cookieString = `${name}=${encodeURIComponent(value)}`

            // Always set Path to / for auth tokens
            cookieString += '; Path=/'

            // Set SameSite for security
            if (options?.sameSite) {
              cookieString += `; SameSite=${options.sameSite}`
            } else {
              cookieString += '; SameSite=Lax'
            }

            // Add other attributes if provided
            if (options?.maxAge) {
              cookieString += `; Max-Age=${options.maxAge}`
            }
            if (options?.domain) {
              cookieString += `; Domain=${options.domain}`
            }
            if (options?.secure) {
              cookieString += '; Secure'
            }

            document.cookie = cookieString
            console.log('[Cookie] Set:', name)
          })
        },
      },
    }
  )
}
