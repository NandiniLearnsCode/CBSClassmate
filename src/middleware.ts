import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import type { CookieToSet } from '@/lib/types'

// Routes that don't require authentication
const publicRoutes = ['/login', '/signup', '/auth/callback', '/invite']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: CookieToSet[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options as Parameters<typeof response.cookies.set>[2])
          )
        },
      },
    }
  )

  // Allow public routes
  if (publicRoutes.some(route => pathname.startsWith(route))) {
    // For auth pages, check if already logged in and redirect to dashboard
    if (pathname === '/login' || pathname === '/signup') {
      const { data: { user } } = await supabase.auth.getUser()

      if (user) {
        return NextResponse.redirect(new URL('/schedule', request.url))
      }
    }
    return response
  }

  // Get user
  const { data: { user } } = await supabase.auth.getUser()

  // If no user, redirect to login
  if (!user) {
    const redirectUrl = new URL('/login', request.url)
    redirectUrl.searchParams.set('redirect', pathname)
    return NextResponse.redirect(redirectUrl)
  }

  // Domain check - enforce @gsb.columbia.edu
  const email = user.email
  if (email && !email.endsWith('@gsb.columbia.edu')) {
    // Sign out unauthorized user
    await supabase.auth.signOut()
    const redirectUrl = new URL('/login', request.url)
    redirectUrl.searchParams.set('error', 'unauthorized_domain')
    return NextResponse.redirect(redirectUrl)
  }

  // Redirect root to schedule page
  if (pathname === '/') {
    return NextResponse.redirect(new URL('/schedule', request.url))
  }

  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
