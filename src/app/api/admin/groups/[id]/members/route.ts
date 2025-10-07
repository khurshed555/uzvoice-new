import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

// Helper function to check admin auth
function isAdmin(request: NextRequest): boolean {
  const adminHeader = request.headers.get('x-admin-auth')
  return adminHeader === 'true'
}

// POST - Add user to group
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!isAdmin(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const { userId } = await request.json()

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }

    // Check if group exists
    const group = await prisma.clanGroup.findUnique({
      where: { id }
    })

    if (!group) {
      return NextResponse.json(
        { error: 'Group not found' },
        { status: 404 }
      )
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Check if user is already in the group
    const existingMembership = await prisma.clanGroupMembership.findFirst({
      where: {
        userId,
        groupId: id
      }
    })

    if (existingMembership) {
      return NextResponse.json(
        { error: 'User is already a member of this group' },
        { status: 400 }
      )
    }

    // Check if user is a member of the clan
    const clanMembership = await prisma.clanMembership.findFirst({
      where: {
        userId,
        clanId: group.clanId
      }
    })

    if (!clanMembership) {
      return NextResponse.json(
        { error: 'User must be a member of the clan to join this group' },
        { status: 400 }
      )
    }

    const membership = await prisma.clanGroupMembership.create({
      data: {
        userId,
        groupId: id
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    })

    return NextResponse.json({ membership }, { status: 201 })
  } catch (error) {
    console.error('Error adding user to group:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// DELETE - Remove user from group
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!isAdmin(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }

    // Check if membership exists
    const membership = await prisma.clanGroupMembership.findFirst({
      where: {
        userId,
        groupId: id
      }
    })

    if (!membership) {
      return NextResponse.json(
        { error: 'User is not a member of this group' },
        { status: 404 }
      )
    }

    await prisma.clanGroupMembership.delete({
      where: { id: membership.id }
    })

    return NextResponse.json({ message: 'User removed from group successfully' })
  } catch (error) {
    console.error('Error removing user from group:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}