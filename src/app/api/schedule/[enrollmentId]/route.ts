import { NextRequest, NextResponse } from 'next/server'
import { getServerUser } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'

// PATCH /api/schedule/[enrollmentId] - Update an enrollment
export async function PATCH(
  request: NextRequest,
  { params }: { params: { enrollmentId: string } }
) {
  try {
    const supabaseUser = await getServerUser()
    if (!supabaseUser?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { visibility, shareTimes } = body

    const user = await prisma.user.findUnique({
      where: { email: supabaseUser.email.toLowerCase() },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Get the enrollment
    const enrollment = await prisma.enrollment.findUnique({
      where: { id: params.enrollmentId },
    })

    if (!enrollment) {
      return NextResponse.json({ error: 'Enrollment not found' }, { status: 404 })
    }

    // Verify ownership
    if (enrollment.userId !== user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    // Build update data
    const updateData: { visibility?: 'PRIVATE' | 'FRIENDS'; shareTimes?: boolean } = {}

    if (visibility !== undefined) {
      if (!['PRIVATE', 'FRIENDS'].includes(visibility)) {
        return NextResponse.json({ error: 'Invalid visibility value' }, { status: 400 })
      }
      updateData.visibility = visibility
    }

    if (shareTimes !== undefined) {
      updateData.shareTimes = Boolean(shareTimes)
    }

    // Update enrollment
    const updatedEnrollment = await prisma.enrollment.update({
      where: { id: params.enrollmentId },
      data: updateData,
      include: {
        course: true,
        section: true,
        term: true,
      },
    })

    return NextResponse.json({ enrollment: updatedEnrollment })
  } catch (error) {
    console.error('Error updating enrollment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE /api/schedule/[enrollmentId] - Remove an enrollment
export async function DELETE(
  request: NextRequest,
  { params }: { params: { enrollmentId: string } }
) {
  try {
    const supabaseUser = await getServerUser()
    if (!supabaseUser?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { email: supabaseUser.email.toLowerCase() },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Get the enrollment
    const enrollment = await prisma.enrollment.findUnique({
      where: { id: params.enrollmentId },
    })

    if (!enrollment) {
      return NextResponse.json({ error: 'Enrollment not found' }, { status: 404 })
    }

    // Verify ownership
    if (enrollment.userId !== user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    // Delete enrollment
    await prisma.enrollment.delete({
      where: { id: params.enrollmentId },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting enrollment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
