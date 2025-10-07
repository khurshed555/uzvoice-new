import { withAuth } from 'next-auth/middleware'
import { NextResponse } from 'next/server'

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl
    const response = NextResponse.next()
    
    // Add security headers
    response.headers.set('X-Frame-Options', 'DENY')
    response.headers.set('X-Content-Type-Options', 'nosniff')
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
    response.headers.set('X-XSS-Protection', '1; mode=block')
    
    // Content Security Policy
    response.headers.set(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self'; frame-ancestors 'none';"
    )
    
    // Admin routes protection - let client handle authentication
    if (pathname.startsWith('/admin')) {
      // Just add security headers, let client-side handle token validation
      return response
    }
    
    // User dashboard routes - require NextAuth session
    if (pathname.startsWith('/dashboard') || pathname.startsWith('/surveys')) {
      return response
    }

    return response
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const { pathname } = req.nextUrl
        
        // Admin routes - allow through (client will handle auth)
        if (pathname.startsWith('/admin')) {
          return true
        }
        
        // User dashboard and survey routes - require a token
        if (pathname.startsWith('/dashboard') || pathname.startsWith('/surveys')) {
          return !!token
        }
        
        return true
      },
    },
  }
)

export const config = {
  matcher: ['/dashboard/:path*', '/surveys/:path*', '/admin/:path*']
}
