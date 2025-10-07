import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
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

    const { id: clanId } = await params

    // Verify user is a member of this clan
    const membership = await prisma.clanMembership.findUnique({
      where: {
        userId_clanId: {
          userId: user.id,
          clanId
        }
      },
      include: {
        clan: {
          select: {
            id: true,
            uuid: true,
            name: true,
            description: true
          }
        }
      }
    })

    if (!membership) {
      return NextResponse.json(
        { error: 'You are not a member of this clan' },
        { status: 403 }
      )
    }

    // Get user's group memberships in this clan
    const userGroups = await prisma.clanGroupMembership.findMany({
      where: {
        userId: user.id,
        group: {
          clanId: clanId
        }
      },
      select: {
        groupId: true
      }
    })

    const userGroupIds = userGroups.map(g => g.groupId)

    // Get surveys for this clan that user has access to
    const surveys = await prisma.survey.findMany({
      where: {
        clanId: clanId,
        isActive: true, // Only show active surveys
        OR: [
          { groupId: null }, // Surveys for all clan members
          { groupId: { in: userGroupIds } } // Surveys for groups user belongs to
        ]
      },
      include: {
        topic: {
          select: {
            name: true
          }
        },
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
            parentId: null
          },
          orderBy: { order: 'asc' }
        },
        responses: {
          where: {
            userId: user.id
          },
          select: {
            id: true
          }
        },
        _count: {
          select: {
            responses: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    // Add hasUserResponse field to each survey
    const surveysWithResponseStatus = surveys.map(survey => ({
      ...survey,
      hasUserResponse: survey.responses.length > 0,
      responses: undefined // Remove the responses array from the response
    }))

    return NextResponse.json({
      clan: membership.clan,
      surveys: surveysWithResponseStatus
    })
  } catch (error) {
    console.error('Error fetching clan surveys:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}