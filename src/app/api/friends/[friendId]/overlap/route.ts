import { NextRequest, NextResponse } from 'next/server'
import { getServerUser } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import type { MeetingTime, TimeBlock } from '@/lib/types'
import { DAYS_OF_WEEK } from '@/lib/constants'

// GET /api/friends/[friendId]/overlap - Get schedule overlap with a friend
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

    // Get my enrollments
    const myEnrollmentQuery: Parameters<typeof prisma.enrollment.findMany>[0] = {
      where: { userId: currentUser.id },
      include: {
        course: true,
        section: true,
      },
    }
    if (termId) myEnrollmentQuery.where!.termId = termId

    const myEnrollments = await prisma.enrollment.findMany(myEnrollmentQuery)

    // Get friend's visible enrollments
    const friendEnrollmentQuery: Parameters<typeof prisma.enrollment.findMany>[0] = {
      where: {
        userId: friend.id,
        visibility: 'FRIENDS',
      },
      include: {
        course: true,
        section: true,
      },
    }
    if (termId) friendEnrollmentQuery.where!.termId = termId

    const friendEnrollments = await prisma.enrollment.findMany(friendEnrollmentQuery)

    // Find shared classes
    const sharedClasses = []
    for (const myEnrollment of myEnrollments) {
      const friendEnrollment = friendEnrollments.find(
        (fe) => fe.courseId === myEnrollment.courseId
      )
      if (friendEnrollment) {
        sharedClasses.push({
          courseCode: myEnrollment.course.code,
          courseTitle: myEnrollment.course.title,
          bothShareTimes: myEnrollment.shareTimes && friendEnrollment.shareTimes,
          mySection: myEnrollment.section?.sectionCode,
          friendSection: friendEnrollment.section?.sectionCode,
        })
      }
    }

    // Calculate common free blocks (only if both share times)
    const commonFreeBlocks: TimeBlock[] = []

    // Get all busy times for both users (only enrollments where shareTimes is true)
    const myBusyTimes: MeetingTime[] = []
    const friendBusyTimes: MeetingTime[] = []

    for (const enrollment of myEnrollments) {
      if (enrollment.shareTimes && enrollment.section?.meetings) {
        myBusyTimes.push(...(enrollment.section.meetings as MeetingTime[]))
      }
    }

    for (const enrollment of friendEnrollments) {
      if (enrollment.shareTimes && enrollment.section?.meetings) {
        friendBusyTimes.push(...(enrollment.section.meetings as MeetingTime[]))
      }
    }

    // Only calculate free blocks if both users have shared times
    if (myBusyTimes.length > 0 && friendBusyTimes.length > 0) {
      // Simple free block calculation for each day (8 AM - 6 PM)
      for (const day of DAYS_OF_WEEK) {
        const myDayBusy = myBusyTimes.filter((m) => m.dayOfWeek === day)
        const friendDayBusy = friendBusyTimes.filter((m) => m.dayOfWeek === day)

        // Get all busy periods
        const allBusy = [...myDayBusy, ...friendDayBusy]

        // Simple approach: find gaps in busy times
        const freeSlots = findFreeSlots(allBusy, '8:00 AM', '6:00 PM')

        for (const slot of freeSlots) {
          commonFreeBlocks.push({
            dayOfWeek: day,
            startTime: slot.startTime,
            endTime: slot.endTime,
          })
        }
      }
    }

    return NextResponse.json({
      friend: {
        id: friend.id,
        name: friend.name,
        email: friend.email,
      },
      sharedClasses,
      commonFreeBlocks,
    })
  } catch (error) {
    console.error('Error calculating overlap:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

function findFreeSlots(
  busyTimes: MeetingTime[],
  dayStart: string,
  dayEnd: string
): { startTime: string; endTime: string }[] {
  if (busyTimes.length === 0) {
    return [{ startTime: dayStart, endTime: dayEnd }]
  }

  // Convert times to minutes for easier calculation
  const toMinutes = (time: string): number => {
    const match = time.match(/(\d{1,2}):?(\d{2})?\s*(AM|PM|am|pm)?/)
    if (!match) return 0
    let hours = parseInt(match[1])
    const minutes = parseInt(match[2] || '0')
    const period = match[3]?.toUpperCase()
    if (period === 'PM' && hours !== 12) hours += 12
    if (period === 'AM' && hours === 12) hours = 0
    return hours * 60 + minutes
  }

  const toTimeStr = (minutes: number): string => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    const period = hours >= 12 ? 'PM' : 'AM'
    const displayHours = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours
    return `${displayHours}:${mins.toString().padStart(2, '0')} ${period}`
  }

  // Sort busy times by start
  const sorted = busyTimes
    .map((bt) => ({
      start: toMinutes(bt.startTime),
      end: toMinutes(bt.endTime),
    }))
    .sort((a, b) => a.start - b.start)

  // Merge overlapping busy times
  const merged: { start: number; end: number }[] = []
  for (const bt of sorted) {
    if (merged.length === 0 || bt.start > merged[merged.length - 1].end) {
      merged.push({ ...bt })
    } else {
      merged[merged.length - 1].end = Math.max(merged[merged.length - 1].end, bt.end)
    }
  }

  // Find gaps
  const dayStartMin = toMinutes(dayStart)
  const dayEndMin = toMinutes(dayEnd)
  const freeSlots: { startTime: string; endTime: string }[] = []

  let currentTime = dayStartMin
  for (const busy of merged) {
    if (busy.start > currentTime) {
      freeSlots.push({
        startTime: toTimeStr(currentTime),
        endTime: toTimeStr(busy.start),
      })
    }
    currentTime = Math.max(currentTime, busy.end)
  }

  if (currentTime < dayEndMin) {
    freeSlots.push({
      startTime: toTimeStr(currentTime),
      endTime: toTimeStr(dayEndMin),
    })
  }

  // Filter out very short slots (less than 30 minutes)
  return freeSlots.filter((slot) => {
    const duration = toMinutes(slot.endTime) - toMinutes(slot.startTime)
    return duration >= 30
  })
}
