import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

// Helper function to check admin auth
function isAdmin(request: NextRequest): boolean {
  const adminHeader = request.headers.get('x-admin-auth')
  return adminHeader === 'true'
}

export async function GET(request: NextRequest) {
  try {
    if (!isAdmin(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const clans = await prisma.clan.findMany({
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        },
        surveys: {
          select: {
            id: true,
            title: true,
            isActive: true
          }
        },
        _count: {
          select: {
            members: true,
            surveys: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({ clans })
  } catch (error) {
    console.error('Error fetching clans:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isAdmin(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { name, description } = await request.json()

    if (!name) {
      return NextResponse.json(
        { error: 'Clan name is required' },
        { status: 400 }
      )
    }

    const clan = await prisma.clan.create({
      data: {
        name,
        description
      },
      include: {
        _count: {
          select: {
            members: true,
            surveys: true
          }
        }
      }
    })

    return NextResponse.json({ clan }, { status: 201 })
  } catch (error) {
    console.error('Error creating clan:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}