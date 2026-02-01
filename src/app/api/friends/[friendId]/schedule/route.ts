import { NextRequest, NextResponse } from 'next/server'
import { getServerUser } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import type { SharedEnrollment, MeetingTime } from '@/lib/types'

// GET /api/friends/[friendId]/schedule - Get a friend's shared schedule
export async function GET(
  request: NextRequest,
  { params }: { params: { friendId: string } }
) {
  try {
    const supabaseUser = await getServerUser()
    if (!supabaseUser?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const termId = searchParams.get('termId')

    // Get current user
    const currentUser = await prisma.user.findUnique({
      where: { email: supabaseUser.email.toLowerCase() },
    })

    if (!currentUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Get friend
    const friend = await prisma.user.findUnique({
      where: { id: params.friendId },
    })

    if (!friend) {
      return NextResponse.json({ error: 'Friend not found' }, { status: 404 })
    }

    // Verify they are accepted friends
    const friendship = await prisma.friendship.findFirst({
      where: {
        status: 'ACCEPTED',
        OR: [
          { requesterId: currentUser.id, receiverId: friend.id },
          { requesterId: friend.id, receiverId: currentUser.id },
        ],
      },
    })

    if (!friendship) {
      return NextResponse.json({ error: 'You are not friends with this user' }, { status: 403 })
    }

    // Get friend's enrollments that are visible to friends
    const enrollments = await prisma.enrollment.findMany({
      where: {
        userId: friend.id,
        visibility: 'FRIENDS', // Only return enrollments shared with friends
        ...(termId && { termId }),
      },
      include: {
        course: true,
        section: true,
        term: true,
      },
    })

    // Format the response, respecting shareTimes setting
    const sharedSchedule: SharedEnrollment[] = enrollments.map((enrollment: { course: { code: string; title: string }; section: { sectionCode: string; faculty: string | null; meetings: unknown } | null; shareTimes: boolean }) => {
      const result: SharedEnrollment = {
        courseCode: enrollment.course.code,
        courseTitle: enrollment.course.title,
      }

      if (enrollment.section) {
        result.sectionCode = enrollment.section.sectionCode
        result.faculty = enrollment.section.faculty || undefined

        // Only include meeting times if shareTimes is true
        if (enrollment.shareTimes && enrollment.section.meetings) {
          result.meetings = enrollment.section.meetings as MeetingTime[]
        }
      }

      return result
    })

    return NextResponse.json({
      friend: {
        id: friend.id,
        name: friend.name,
        email: friend.email,
      },
      schedule: sharedSchedule,
    })
  } catch (error) {
    console.error('Error fetching friend schedule:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
