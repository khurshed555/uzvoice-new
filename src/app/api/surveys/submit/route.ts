import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/db'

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

    const { surveyId, responses } = await request.json()

    if (!surveyId || !responses || !Array.isArray(responses)) {
      return NextResponse.json(
        { error: 'Survey ID and responses are required' },
        { status: 400 }
      )
    }

    // Verify survey exists and get its questions
    const survey = await prisma.survey.findUnique({
      where: { id: surveyId },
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
        userId: user.id,
        surveyId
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
          userId: user.id,
          surveyId,
          questionId,
          textValue: textValue || null,
          optionId: optionId || null
        }
      })
    })

    await Promise.all(responsePromises)

    return NextResponse.json({ 
      message: 'Survey responses submitted successfully',
      surveyId,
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