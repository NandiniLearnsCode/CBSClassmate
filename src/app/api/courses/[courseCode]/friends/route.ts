import { NextRequest, NextResponse } from 'next/server'
import { getServerUser } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'

// GET /api/courses/[courseCode]/friends - Get friends enrolled in a specific course
export async function GET(
  request: NextRequest,
  { params }: { params: { courseCode: string } }
) {
  try {
    const supabaseUser = await getServerUser()
    if (!supabaseUser?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const termId = searchParams.get('termId')
    const courseCode = params.courseCode.toUpperCase()

    // Get current user
    const currentUser = await prisma.user.findUnique({
      where: { email: supabaseUser.email.toLowerCase() },
    })

    if (!currentUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Get course
    const course = await prisma.course.findUnique({
      where: { code: courseCode },
    })

    if (!course) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 })
    }

    // Get all accepted friends
    const friendships = await prisma.friendship.findMany({
      where: {
        status: 'ACCEPTED',
        OR: [
          { requesterId: currentUser.id },
          { receiverId: currentUser.id },
        ],
      },
      include: {
        requester: true,
        receiver: true,
      },
    })

    // Extract friend IDs
    const friendIds = friendships.map((f: { requesterId: string; receiverId: string }) =>
      f.requesterId === currentUser.id ? f.receiverId : f.requesterId
    )

    if (friendIds.length === 0) {
      return NextResponse.json({
        course: {
          code: course.code,
          title: course.title,
        },
        classmates: [],
      })
    }

    // Build enrollment query
    const enrollments = await prisma.enrollment.findMany({
      where: {
        courseId: course.id,
        userId: { in: friendIds },
        visibility: 'FRIENDS', // Only get enrollments shared with friends
        ...(termId && { termId }),
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        section: { select: { sectionCode: true } },
      },
    })

    // Format response
    const classmates = enrollments.map((enrollment: { user: { id: string; name: string | null; email: string }; section: { sectionCode: string } | null }) => ({
      id: enrollment.user.id,
      name: enrollment.user.name,
      email: enrollment.user.email,
      sectionCode: enrollment.section?.sectionCode,
    }))

    return NextResponse.json({
      course: {
        code: course.code,
        title: course.title,
      },
      classmates,
    })
  } catch (error) {
    console.error('Error fetching classmates:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
