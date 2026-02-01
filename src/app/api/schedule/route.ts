import { NextRequest, NextResponse } from 'next/server'
import { getServerUser } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { DEFAULT_TERM } from '@/lib/constants'

// GET /api/schedule - Get current user's schedule
export async function GET(request: NextRequest) {
  try {
    const supabaseUser = await getServerUser()
    if (!supabaseUser?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const termId = searchParams.get('termId')

    const user = await prisma.user.findUnique({
      where: { email: supabaseUser.email.toLowerCase() },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Build query
    const query: Parameters<typeof prisma.enrollment.findMany>[0] = {
      where: { userId: user.id },
      include: {
        course: true,
        section: true,
        term: true,
      },
      orderBy: { createdAt: 'desc' },
    }

    if (termId) {
      query.where!.termId = termId
    }

    const enrollments = await prisma.enrollment.findMany(query)

    return NextResponse.json({ enrollments })
  } catch (error) {
    console.error('Error fetching schedule:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/schedule - Add a new enrollment
export async function POST(request: NextRequest) {
  try {
    const supabaseUser = await getServerUser()
    if (!supabaseUser?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { courseCode, courseTitle, sectionCode, termName, visibility, shareTimes, meetings, faculty } = body

    if (!courseCode || !courseTitle) {
      return NextResponse.json({ error: 'Course code and title are required' }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { email: supabaseUser.email.toLowerCase() },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Get or create term
    const termToUse = termName || DEFAULT_TERM
    let term = await prisma.term.findUnique({
      where: { name: termToUse },
    })

    if (!term) {
      term = await prisma.term.create({
        data: { name: termToUse },
      })
    }

    // Get or create course
    let course = await prisma.course.findUnique({
      where: { code: courseCode.toUpperCase() },
    })

    if (!course) {
      course = await prisma.course.create({
        data: {
          code: courseCode.toUpperCase(),
          title: courseTitle,
        },
      })
    }

    // Get or create section if provided
    let section = null
    if (sectionCode) {
      section = await prisma.section.findFirst({
        where: {
          courseId: course.id,
          termId: term.id,
          sectionCode: sectionCode,
        },
      })

      if (!section) {
        section = await prisma.section.create({
          data: {
            courseId: course.id,
            termId: term.id,
            sectionCode: sectionCode,
            faculty: faculty || null,
            meetings: meetings || null,
          },
        })
      }
    }

    // Check if already enrolled
    const existingEnrollment = await prisma.enrollment.findFirst({
      where: {
        userId: user.id,
        courseId: course.id,
        termId: term.id,
      },
    })

    if (existingEnrollment) {
      return NextResponse.json({ error: 'You are already enrolled in this course' }, { status: 400 })
    }

    // Create enrollment
    const enrollment = await prisma.enrollment.create({
      data: {
        userId: user.id,
        courseId: course.id,
        termId: term.id,
        sectionId: section?.id || null,
        visibility: visibility || user.defaultVisibility,
        shareTimes: shareTimes ?? false,
      },
      include: {
        course: true,
        section: true,
        term: true,
      },
    })

    return NextResponse.json({ enrollment })
  } catch (error) {
    console.error('Error creating enrollment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
