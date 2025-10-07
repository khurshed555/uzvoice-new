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
    // Get survey with questions
    const survey = await prisma.survey.findUnique({
      where: { id },
      include: {
        topic: {
          select: {
            id: true,
            name: true
          }
        },
        questions: {
          include: {
            options: true
          },
          where: {
            parentId: null
          },
          orderBy: { order: 'asc' }
        },
        _count: {
          select: {
            responses: true
          }
        }
      }
    })

    if (!survey) {
      return NextResponse.json(
        { error: 'Survey not found' },
        { status: 404 }
      )
    }

    // Get all responses for this survey
    const responses = await prisma.response.findMany({
      where: {
        surveyId: id
      },
      include: {
        question: {
          include: {
            options: true
          }
        },
        option: true,
        user: {
          select: {
            name: true,
            email: true
          }
        }
      }
    })

    // Process results for each question
    const results = await Promise.all(
      survey.questions.map(async (question) => {
        const questionResponses = responses.filter(r => r.questionId === question.id)
        
        // For choice questions, calculate option statistics
        const optionResults = question.options.map(option => {
          const optionCount = questionResponses.filter(r => r.optionId === option.id).length
          const percentage = questionResponses.length > 0 ? (optionCount / questionResponses.length) * 100 : 0
          
          return {
            optionId: option.id,
            option,
            count: optionCount,
            percentage
          }
        })

        // For text questions, get all text responses
        const textResponses = questionResponses
          .filter(r => r.textValue !== null)
          .map(r => ({
            id: r.id,
            textValue: r.textValue,
            createdAt: r.createdAt.toISOString(),
            user: r.user
          }))
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

        return {
          questionId: question.id,
          question,
          totalResponses: questionResponses.length,
          optionResults,
          textResponses
        }
      })
    )

    return NextResponse.json({
      survey,
      results
    })
  } catch (error) {
    console.error('Error fetching survey results:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}