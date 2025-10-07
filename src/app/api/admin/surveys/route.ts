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

    const { searchParams } = new URL(request.url)
    const topicId = searchParams.get('topicId')

    const whereClause = topicId ? { topicId } : {}

    const surveys = await prisma.survey.findMany({
      where: whereClause,
      include: {
        topic: {
          select: {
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
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({ surveys })
  } catch (error) {
    console.error('Error fetching surveys:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isAdmin(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { title, description, topicId, groupId, isPublic = false, isActive = true } = body
    const requestClanId = body.clanId

    if (!title || !topicId) {
      return NextResponse.json(
        { error: 'Title and topic ID are required' },
        { status: 400 }
      )
    }

    let finalClanId = requestClanId
    let validatedGroup = null

    // If groupId is provided, verify it exists and get the clan from it
    if (groupId) {
      const group = await prisma.clanGroup.findUnique({
        where: { id: groupId },
        include: { clan: true }
      })

      if (!group) {
        return NextResponse.json(
          { error: 'Group not found' },
          { status: 404 }
        )
      }

      validatedGroup = group

      // If both clanId and groupId are provided, ensure they match
      if (requestClanId && group.clanId !== requestClanId) {
        return NextResponse.json(
          { error: 'Group does not belong to the specified clan' },
          { status: 400 }
        )
      }

      // Set the clan ID from the group
      finalClanId = group.clanId
    }

    // If clanId is provided (either directly or from group), verify it exists
    if (finalClanId) {
      const clan = await prisma.clan.findUnique({
        where: { id: finalClanId }
      })

      if (!clan) {
        return NextResponse.json(
          { error: 'Clan not found' },
          { status: 404 }
        )
      }
    }

    // Check if topic exists
    const topic = await prisma.topic.findUnique({
      where: { id: topicId }
    })

    if (!topic) {
      return NextResponse.json(
        { error: 'Topic not found' },
        { status: 404 }
      )
    }

    const survey = await prisma.survey.create({
      data: {
        title,
        description,
        topicId,
        clanId: finalClanId,
        groupId,
        isPublic,
        isActive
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

    return NextResponse.json({ survey }, { status: 201 })
  } catch (error) {
    console.error('Error creating survey:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}