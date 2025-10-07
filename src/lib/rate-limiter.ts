import { NextRequest } from 'next/server'

interface RateLimitOptions {
  interval: number // Time window in milliseconds
  uniqueTokenPerInterval: number // Max requests per interval
}

interface RateLimitResult {
  success: boolean
  limit: number
  remaining: number
  reset: Date
}

// Simple in-memory rate limiter (for production, consider Redis)
const rateLimitMap = new Map()

export function rateLimit(options: RateLimitOptions) {
  return {
    check: (request: NextRequest, token: string): RateLimitResult => {
      const now = Date.now()
      const windowStart = now - options.interval

      // Get or create token record
      const tokenKey = `${token}_${Math.floor(now / options.interval)}`
      
      if (!rateLimitMap.has(tokenKey)) {
        rateLimitMap.set(tokenKey, {
          count: 0,
          resetTime: now + options.interval
        })
      }

      const record = rateLimitMap.get(tokenKey)
      
      // Clean up old entries
      rateLimitMap.forEach((value, key) => {
        if (value.resetTime < now) {
          rateLimitMap.delete(key)
        }
      })

      const success = record.count < options.uniqueTokenPerInterval
      if (success) {
        record.count++
      }

      return {
        success,
        limit: options.uniqueTokenPerInterval,
        remaining: Math.max(0, options.uniqueTokenPerInterval - record.count),
        reset: new Date(record.resetTime)
      }
    }
  }
}

// Get client IP address
export function getClientIP(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for')
  const realIp = request.headers.get('x-real-ip')
  
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  
  if (realIp) {
    return realIp
  }
  
  return '127.0.0.1' // fallback IP
}