import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/db'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ uuid: string }> }
) {
  try {
    const { uuid } = await params
    const { responses, userInfo } = await request.json()

    if (!responses || !Array.isArray(responses)) {
      return NextResponse.json(
        { error: 'Responses are required' },
        { status: 400 }
      )
    }

    // Verify survey exists and get its questions
    const survey = await prisma.survey.findUnique({
      where: { uuid },
      include: {
        questions: {
          include: { options: true }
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
        { status: 400 }
      )
    }

    let userId: string | null = null

    // If survey is private, require authentication
    if (!survey.isPublic) {
      const session = await getServerSession()
      
      if (!session?.user?.email) {
        return NextResponse.json({ error: 'Unauthorized - private survey requires login' }, { status: 401 })
      }

      // Get user from database
      const user = await prisma.user.findUnique({
        where: { email: session.user.email }
      })

      if (!user) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 })
      }

      userId = user.id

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
      }
    } else {
      // For public surveys, create an anonymous user if no info provided
      if (userInfo?.email) {
        // Try to find existing user or create one
        let user = await prisma.user.findUnique({
          where: { email: userInfo.email }
        })
        
        if (!user) {
          // Create a user for identified submission
          user = await prisma.user.create({
            data: {
              email: userInfo.email,
              name: userInfo.name || 'Anonymous User',
              password: 'anonymous' // placeholder password for public submissions
            }
          })
        }
        userId = user.id
      } else {
        // Create anonymous user for this submission
        const anonymousUser = await prisma.user.create({
          data: {
            email: `anonymous_${Date.now()}@survey.local`,
            name: 'Anonymous User',
            password: 'anonymous'
          }
        })
        userId = anonymousUser.id
      }
    }

    // Validate required questions are answered
    const requiredQuestions = survey.questions.filter(q => q.required)
    const answeredQuestionIds = responses.map(r => r.questionId)
    
    for (const requiredQ of requiredQuestions) {
      if (!answeredQuestionIds.includes(requiredQ.id)) {
        return NextResponse.json(
          { error: `Required question "${requiredQ.title}" must be answered` },
          { status: 400 }
        )
      }
    }

    // Delete existing responses for this user and survey
    await prisma.response.deleteMany({
      where: {
        userId,
        surveyId: survey.id
      }
    })

    // Create new responses
    const responsePromises = responses.map(async (response) => {
      const { questionId, textValue, optionId } = response
      
      // Verify question belongs to this survey
      const question = survey.questions.find(q => q.id === questionId)
      if (!question) {
        throw new Error(`Question ${questionId} not found in survey`)
      }

      // Verify option belongs to this question if provided
      if (optionId) {
        const option = question.options.find(o => o.id === optionId)
        if (!option) {
          throw new Error(`Option ${optionId} not found for question ${questionId}`)
        }
      }

      return prisma.response.create({
        data: {
          userId,
          surveyId: survey.id,
          questionId,
          textValue: textValue || null,
          optionId: optionId || null
        }
      })
    })

    await Promise.all(responsePromises)

    return NextResponse.json({ 
      message: 'Survey responses submitted successfully',
      surveyId: survey.id,
      responseCount: responses.length
    })
  } catch (error) {
    console.error('Error submitting survey:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}