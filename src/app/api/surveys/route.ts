import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET() {
  try {
    const surveys = await prisma.survey.findMany({
      where: {
        isActive: true
      },
      include: {
        topic: {
          select: {
            name: true
          }
        },
        questions: {
          include: {
            options: {
              orderBy: { order: 'asc' }
            },
            subQuestions: {
              include: {
                options: {
                  orderBy: { order: 'asc' }
                }
              }
            }
          },
          where: {
            parentId: null
          },
          orderBy: { order: 'asc' }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    // Only return surveys that have questions
    const activeSurveys = surveys.filter(survey => survey.questions.length > 0)

    return NextResponse.json({ surveys: activeSurveys })
  } catch (error) {
    console.error('Error fetching surveys:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}