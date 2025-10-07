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

    return NextResponse.json({ survey })
  } catch (error) {
    console.error('Error fetching survey:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!isAdmin(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { title, description, isPublic, isActive } = await request.json()
    const { id } = await params

    if (!title) {
      return NextResponse.json(
        { error: 'Survey title is required' },
        { status: 400 }
      )
    }

    // Check if survey exists
    const existingSurvey = await prisma.survey.findUnique({
      where: { id }
    })

    if (!existingSurvey) {
      return NextResponse.json(
        { error: 'Survey not found' },
        { status: 404 }
      )
    }

    const survey = await prisma.survey.update({
      where: { id },
      data: {
        title,
        description,
        isPublic: isPublic !== undefined ? isPublic : existingSurvey.isPublic,
        isActive: isActive !== undefined ? isActive : existingSurvey.isActive
      },
      include: {
        topic: {
          select: {
            name: true
          }
        },
        _count: {
          select: {
            responses: true
          }
        }
      }
    })

    return NextResponse.json({ survey })
  } catch (error) {
    console.error('Error updating survey:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!isAdmin(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    // Check if survey exists
    const existingSurvey = await prisma.survey.findUnique({
      where: { id }
    })

    if (!existingSurvey) {
      return NextResponse.json(
        { error: 'Survey not found' },
        { status: 404 }
      )
    }

    await prisma.survey.delete({
      where: { id }
    })

    return NextResponse.json({ message: 'Survey deleted successfully' })
  } catch (error) {
    console.error('Error deleting survey:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}