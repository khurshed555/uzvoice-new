import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/db'

export async function GET() {
  try {
    const session = await getServerSession()
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Get user's clan memberships
    const memberships = await prisma.clanMembership.findMany({
      where: { userId: user.id },
      include: {
        clan: {
          include: {
            _count: {
              select: {
                members: true,
                surveys: true
              }
            }
          }
        }
      },
      orderBy: { joinedAt: 'desc' }
    })

    const clans = memberships.map(membership => ({
      ...membership.clan,
      membership: {
        id: membership.id,
        role: membership.role,
        joinedAt: membership.joinedAt
      }
    }))

    return NextResponse.json({ clans })
  } catch (error) {
    console.error('Error fetching user clans:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession()
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const { clanUuid } = await request.json()

    if (!clanUuid) {
      return NextResponse.json(
        { error: 'Clan UUID is required' },
        { status: 400 }
      )
    }

    // Find clan by UUID
    const clan = await prisma.clan.findUnique({
      where: { uuid: clanUuid }
    })

    if (!clan) {
      return NextResponse.json(
        { error: 'Clan not found' },
        { status: 404 }
      )
    }

    // Check if user is already a member
    const existingMembership = await prisma.clanMembership.findUnique({
      where: {
        userId_clanId: {
          userId: user.id,
          clanId: clan.id
        }
      }
    })

    if (existingMembership) {
      return NextResponse.json(
        { error: 'You are already a member of this clan' },
        { status: 400 }
      )
    }

    // Create membership
    const membership = await prisma.clanMembership.create({
      data: {
        userId: user.id,
        clanId: clan.id,
        role: 'MEMBER'
      },
      include: {
        clan: {
          include: {
            _count: {
              select: {
                members: true,
                surveys: true
              }
            }
          }
        }
      }
    })

    const clanWithMembership = {
      ...membership.clan,
      membership: {
        id: membership.id,
        role: membership.role,
        joinedAt: membership.joinedAt
      }
    }

    return NextResponse.json({ clan: clanWithMembership }, { status: 201 })
  } catch (error) {
    console.error('Error joining clan:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}