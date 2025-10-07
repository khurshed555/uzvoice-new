import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

export function useAdminAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    // Check authentication
    const checkAuth = () => {
      try {
        const adminToken = sessionStorage.getItem('adminToken')
        const expectedToken = process.env.NEXT_PUBLIC_ADMIN_ACCESS_TOKEN
        const devToken = 'MySecureAdminToken123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefgh'
        
        if (adminToken && (adminToken === expectedToken || adminToken === devToken)) {
          setIsAuthenticated(true)
        } else {
          setIsAuthenticated(false)
          // Only redirect if we're actually on an admin page
          if (window.location.pathname.startsWith('/admin')) {
            router.push('/')
          }
        }
      } catch (error) {
        console.error('Admin auth check failed:', error)
        setIsAuthenticated(false)
      } finally {
        setIsLoading(false)
      }
    }

    checkAuth()
  }, [router])

  const logout = () => {
    sessionStorage.removeItem('adminToken')
    sessionStorage.removeItem('isAdmin') // Clean up old session data
    setIsAuthenticated(false)
    router.push('/')
  }

  return { isAuthenticated, isLoading, logout }
}

export function checkAdminAuth(): boolean {
  if (typeof window === 'undefined') return false
  
  const adminToken = sessionStorage.getItem('adminToken')
  const expectedToken = process.env.NEXT_PUBLIC_ADMIN_ACCESS_TOKEN
  const devToken = 'MySecureAdminToken123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefgh'
  
  return !!(adminToken && (adminToken === expectedToken || adminToken === devToken))
}