import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

// Helper function to check admin auth
function isAdmin(request: NextRequest): boolean {
  const adminHeader = request.headers.get('x-admin-auth')
  return adminHeader === 'true'
}

export async function POST(request: NextRequest) {
  try {
    if (!isAdmin(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { surveyId, title, description, type, required, options, parentId, conditions } = await request.json()

    if (!surveyId || !title || !type) {
      return NextResponse.json(
        { error: 'Survey ID, title, and type are required' },
        { status: 400 }
      )
    }

    // Check if survey exists
    const survey = await prisma.survey.findUnique({
      where: { id: surveyId }
    })

    if (!survey) {
      return NextResponse.json(
        { error: 'Survey not found' },
        { status: 404 }
      )
    }

    // Get the next order number (only for main questions, sub-questions use parent's order + 0.1, 0.2, etc.)
    let order: number
    if (parentId) {
      // For sub-questions, find the parent's order and add a decimal increment
      const parentQuestion = await prisma.question.findUnique({ where: { id: parentId } })
      if (!parentQuestion) {
        return NextResponse.json({ error: 'Parent question not found' }, { status: 404 })
      }
      
      const siblingSubQuestions = await prisma.question.findMany({
        where: { parentId },
        orderBy: { order: 'desc' }
      })
      
      order = siblingSubQuestions.length > 0 
        ? siblingSubQuestions[0].order + 0.1 
        : parentQuestion.order + 0.1
    } else {
      // For main questions
      const lastQuestion = await prisma.question.findFirst({
        where: { 
          surveyId,
          parentId: null // Only count main questions
        },
        orderBy: { order: 'desc' }
      })
      order = (lastQuestion?.order || 0) + 1
    }

    // Create question
    const question = await prisma.question.create({
      data: {
        title,
        description,
        type,
        required: required || false,
        order,
        surveyId,
        parentId
      }
    })

    // Create options if provided (for multiple choice questions)
    let questionOptions: any[] = []
    if (options && Array.isArray(options) && options.length > 0) {
      questionOptions = await Promise.all(
        options.map((option, index) =>
          prisma.questionOption.create({
            data: {
              text: option.text,
              order: index,
              questionId: question.id
            }
          })
        )
      )
    }

    // Create conditions if provided (for sub-questions)
    let questionConditions: any[] = []
    if (conditions && Array.isArray(conditions) && conditions.length > 0) {
      questionConditions = await Promise.all(
        conditions.map((condition) =>
          prisma.questionCondition.create({
            data: {
              questionId: question.id,
              triggerOptionId: condition.triggerOptionId
            }
          })
        )
      )
    }

    return NextResponse.json({
      question: {
        ...question,
        options: questionOptions,
        conditions: questionConditions
      }
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating question:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}