import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { rateLimit, getClientIP } from '@/lib/rate-limiter'

// Rate limiter for admin API (100 requests per 15 minutes)
const limiter = rateLimit({
  interval: 15 * 60 * 1000, // 15 minutes
  uniqueTokenPerInterval: 100, // Limit each IP to 100 requests per interval
})

// Helper function to check admin auth with rate limiting
function isAdmin(request: NextRequest): { authorized: boolean; rateLimited?: boolean } {
  // Check rate limiting first
  const ip = getClientIP(request)
  const { success } = limiter.check(request, ip)
  
  if (!success) {
    return { authorized: false, rateLimited: true }
  }
  
  const adminHeader = request.headers.get('x-admin-auth')
  return { authorized: adminHeader === 'true' }
}

export async function GET(request: NextRequest) {
  try {
    const authCheck = isAdmin(request)
    if (!authCheck.authorized) {
      const status = authCheck.rateLimited ? 429 : 401
      const error = authCheck.rateLimited ? 'Too many requests' : 'Unauthorized'
      return NextResponse.json({ error }, { status })
    }

    // Get all topics with their surveys and questions
    const topics = await prisma.topic.findMany({
      include: {
        surveys: {
          include: {
            group: {
              select: {
                id: true,
                name: true
              }
            },
            questions: {
              include: {
                options: true,
                subQuestions: {
                  include: {
                    options: true
                  }
                }
              },
              where: {
                parentId: null // Only get main questions, sub-questions are included via subQuestions relation
              },
              orderBy: { order: 'asc' }
            },
            _count: {
              select: {
                responses: true
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({ topics })
  } catch (error) {
    console.error('Error fetching topics:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const authCheck = isAdmin(request)
    if (!authCheck.authorized) {
      const status = authCheck.rateLimited ? 429 : 401
      const error = authCheck.rateLimited ? 'Too many requests' : 'Unauthorized'
      return NextResponse.json({ error }, { status })
    }

    const { name } = await request.json()

    if (!name) {
      return NextResponse.json(
        { error: 'Topic name is required' },
        { status: 400 }
      )
    }

    // Check if topic already exists
    const existingTopic = await prisma.topic.findUnique({
      where: { name }
    })

    if (existingTopic) {
      return NextResponse.json(
        { error: 'Topic with this name already exists' },
        { status: 400 }
      )
    }

    const topic = await prisma.topic.create({
      data: { name }
    })

    return NextResponse.json({ topic }, { status: 201 })
  } catch (error) {
    console.error('Error creating topic:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}