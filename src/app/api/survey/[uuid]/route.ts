import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ uuid: string }> }
) {
  try {
    const { uuid } = await params

    const survey = await prisma.survey.findUnique({
      where: { uuid },
      include: {
        topic: {
          select: {
            name: true
          }
        },
        clan: {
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
        }
      }
    })

    if (!survey) {
      return NextResponse.json(
        { error: 'Survey not found' },
        { status: 404 }
      )
    }

    if (!survey.isActive) {
      return NextResponse.json(
        { error: 'Survey is not active' },
        { status: 404 }
      )
    }

    // Check for authenticated user and existing responses
    const session = await getServerSession()
    let hasUserResponse = false
    
    if (session?.user?.email) {
      const user = await prisma.user.findUnique({
        where: { email: session.user.email }
      })
      
      if (user) {
        // Check if user has already responded
        const existingResponse = await prisma.response.findFirst({
          where: {
            surveyId: survey.id,
            userId: user.id
          }
        })
        
        hasUserResponse = !!existingResponse
        
        // For private surveys, check authentication
        if (!survey.isPublic) {
          // If this is a clan survey, verify clan membership
          if (survey.clanId) {
            const membership = await prisma.clanMembership.findUnique({
              where: {
                userId_clanId: {
                  userId: user.id,
                  clanId: survey.clanId
                }
              }
            })
            
            if (!membership) {
              return NextResponse.json(
                { error: 'This survey is exclusive to clan members' },
                { status: 403 }
              )
            }
            
            // If this is a group-specific survey, verify group membership
            if (survey.groupId) {
              const groupMembership = await prisma.clanGroupMembership.findUnique({
                where: {
                  userId_groupId: {
                    userId: user.id,
                    groupId: survey.groupId
                  }
                }
              })
              
              if (!groupMembership) {
                return NextResponse.json(
                  { error: `This survey is exclusive to members of the ${survey.group?.name || 'specified'} group` },
                  { status: 403 }
                )
              }
            }
          }
        }
      } else if (!survey.isPublic) {
        return NextResponse.json(
          { error: 'Authentication required for private surveys' },
          { status: 401 }
        )
      }
    } else if (!survey.isPublic) {
      return NextResponse.json(
        { error: 'Authentication required for private surveys' },
        { status: 401 }
      )
    }

    return NextResponse.json({ survey, hasUserResponse })
  } catch (error) {
    console.error('Error fetching survey:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}