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

    const url = new URL(request.url)
    const topicId = url.searchParams.get('topicId')

    if (!topicId) {
      return NextResponse.json(
        { error: 'Topic ID is required' },
        { status: 400 }
      )
    }

    // Get topic with surveys and their questions/responses
    const topic = await prisma.topic.findUnique({
      where: { id: topicId },
      include: {
        surveys: {
          include: {
            questions: {
              include: {
                options: {
                  orderBy: { order: 'asc' }
                },
                responses: {
                  include: {
                    user: {
                      select: {
                        id: true,
                        name: true,
                        email: true
                      }
                    },
                    option: true
                  }
                }
              },
              orderBy: { order: 'asc' }
            }
          }
        }
      }
    })

    if (!topic) {
      return NextResponse.json(
        { error: 'Topic not found' },
        { status: 404 }
      )
    }

    // Calculate response statistics
    const responseStats = {
      totalResponses: 0,
      uniqueUsers: new Set(),
      questionStats: {} as any
    }

    // Process questions from all surveys in the topic
    const allQuestions = topic.surveys.flatMap(survey => survey.questions)
    allQuestions.forEach(question => {
      const questionResponses = question.responses
      const uniqueUsersForQuestion = new Set(questionResponses.map(r => r.userId))
      
      responseStats.questionStats[question.id] = {
        questionTitle: question.title,
        questionType: question.type,
        totalResponses: questionResponses.length,
        uniqueUsers: uniqueUsersForQuestion.size,
        responses: questionResponses,
        optionCounts: {} as any
      }

      // Count option responses for choice questions
      if (['SINGLE_CHOICE', 'MULTIPLE_CHOICE'].includes(question.type)) {
        question.options.forEach(option => {
          const optionResponses = questionResponses.filter(r => r.optionId === option.id)
          responseStats.questionStats[question.id].optionCounts[option.id] = {
            text: option.text,
            count: optionResponses.length,
            percentage: uniqueUsersForQuestion.size > 0 
              ? ((optionResponses.length / uniqueUsersForQuestion.size) * 100).toFixed(1)
              : '0'
          }
        })
      }

      // Add unique users to overall count
      questionResponses.forEach(response => {
        responseStats.uniqueUsers.add(response.userId)
      })
    })

    responseStats.totalResponses = responseStats.uniqueUsers.size

    return NextResponse.json({
      topic: {
        id: topic.id,
        name: topic.name,
        questions: allQuestions
      },
      stats: {
        totalResponses: responseStats.totalResponses,
        questionStats: responseStats.questionStats
      }
    })
  } catch (error) {
    console.error('Error fetching survey results:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}