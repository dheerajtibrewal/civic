import { type NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

const protectedRoutes = ['/my-reports', '/report']
const authRoutes = ['/auth/login', '/auth/register']

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  // Create Supabase server client
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options)
          })
        },
      },
    }
  )

  // Get user session
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const pathname = request.nextUrl.pathname

  // Check if accessing protected routes
  const isProtectedRoute = protectedRoutes.some((route) => pathname.startsWith(route))
  const isAuthRoute = authRoutes.some((route) => pathname.startsWith(route))

  if (isProtectedRoute) {
    if (!user) {
      console.log('[Middleware] No user found, redirecting to login')
      return NextResponse.redirect(new URL('/auth/login', request.url))
    }
    console.log('[Middleware] User authenticated, allowing access:', user.email)
  }

  if (isAuthRoute) {
    if (user) {
      console.log('[Middleware] User already authenticated, redirecting to /my-reports')
      return NextResponse.redirect(new URL('/my-reports', request.url))
    }
  }

  return response
}

export const config = {
  matcher: ['/my-reports/:path*', '/report/:path*', '/auth/:path*'],
}
