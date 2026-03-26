import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const error = searchParams.get('error')
  const error_description = searchParams.get('error_description')

  // Handle OAuth errors
  if (error) {
    console.error('[OAuth Error]', { error, error_description })
    return NextResponse.redirect(
      new URL(
        `/auth/login?error=${encodeURIComponent(error_description || error)}`,
        request.url
      )
    )
  }

  if (code) {
    try {
      // Create the redirect response first — cookies must be set ON this response
      const redirectResponse = NextResponse.redirect(new URL('/my-reports', request.url))

      const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          cookies: {
            getAll() {
              return request.cookies.getAll().map(({ name, value }) => ({ name, value }))
            },
            setAll(cookiesToSet) {
              // Write session cookies directly onto the redirect response
              cookiesToSet.forEach(({ name, value, options }) => {
                redirectResponse.cookies.set({ name, value, ...options })
              })
            },
          },
        }
      )

      const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)

      if (exchangeError) {
        console.error('[Session Exchange Error]', exchangeError)
        return NextResponse.redirect(
          new URL(
            `/auth/login?error=${encodeURIComponent(exchangeError.message)}`,
            request.url
          )
        )
      }

      if (data?.session) {
        console.log('[Auth Success] User:', data.session.user?.email)
        return redirectResponse  // cookies already attached
      }
    } catch (err) {
      console.error('[Callback Error]', err)
      return NextResponse.redirect(
        new URL('/auth/login?error=An%20unexpected%20error%20occurred', request.url)
      )
    }
  }

  // No code or error - redirect to login
  return NextResponse.redirect(new URL('/auth/login', request.url))
}
