import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

// Helper function to check admin auth
function isAdmin(request: NextRequest): boolean {
  const adminHeader = request.headers.get('x-admin-auth')
  return adminHeader === 'true'
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!isAdmin(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    const clan = await prisma.clan.findUnique({
      where: { id },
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
          },
          orderBy: { joinedAt: 'desc' }
        },
        surveys: {
          include: {
            topic: {
              select: {
                name: true
              }
            },
            _count: {
              select: {
                responses: true
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        },
        _count: {
          select: {
            members: true,
            surveys: true
          }
        }
      }
    })

    if (!clan) {
      return NextResponse.json(
        { error: 'Clan not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ clan })
  } catch (error) {
    console.error('Error fetching clan:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!isAdmin(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const { name, description } = await request.json()

    if (!name) {
      return NextResponse.json(
        { error: 'Clan name is required' },
        { status: 400 }
      )
    }

    // Check if clan exists
    const existingClan = await prisma.clan.findUnique({
      where: { id }
    })

    if (!existingClan) {
      return NextResponse.json(
        { error: 'Clan not found' },
        { status: 404 }
      )
    }

    const clan = await prisma.clan.update({
      where: { id },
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

    return NextResponse.json({ clan })
  } catch (error) {
    console.error('Error updating clan:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!isAdmin(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    // Check if clan exists
    const existingClan = await prisma.clan.findUnique({
      where: { id }
    })

    if (!existingClan) {
      return NextResponse.json(
        { error: 'Clan not found' },
        { status: 404 }
      )
    }

    await prisma.clan.delete({
      where: { id }
    })

    return NextResponse.json({ message: 'Clan deleted successfully' })
  } catch (error) {
    console.error('Error deleting clan:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}