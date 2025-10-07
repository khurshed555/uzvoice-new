import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/db'

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ membershipId: string }> }
) {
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

    const { membershipId } = await params

    // Find membership
    const membership = await prisma.clanMembership.findUnique({
      where: { id: membershipId },
      include: {
        clan: true
      }
    })

    if (!membership) {
      return NextResponse.json(
        { error: 'Membership not found' },
        { status: 404 }
      )
    }

    // Check if the membership belongs to the current user
    if (membership.userId !== user.id) {
      return NextResponse.json(
        { error: 'You can only leave your own clan memberships' },
        { status: 403 }
      )
    }

    // Delete membership
    await prisma.clanMembership.delete({
      where: { id: membershipId }
    })

    return NextResponse.json({ 
      message: `Successfully left ${membership.clan.name}` 
    })
  } catch (error) {
    console.error('Error leaving clan:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}