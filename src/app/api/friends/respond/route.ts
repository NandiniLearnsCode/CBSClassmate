import { NextRequest, NextResponse } from 'next/server'
import { getServerUser } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'

// POST /api/friends/respond - Accept or decline a friend request
export async function POST(request: NextRequest) {
  try {
    const supabaseUser = await getServerUser()
    if (!supabaseUser?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { friendshipId, action } = body

    if (!friendshipId || !action) {
      return NextResponse.json({ error: 'friendshipId and action are required' }, { status: 400 })
    }

    if (!['accept', 'decline'].includes(action)) {
      return NextResponse.json({ error: 'Action must be accept or decline' }, { status: 400 })
    }

    // Get current user
    const currentUser = await prisma.user.findUnique({
      where: { email: supabaseUser.email.toLowerCase() },
    })

    if (!currentUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Get the friendship
    const friendship = await prisma.friendship.findUnique({
      where: { id: friendshipId },
    })

    if (!friendship) {
      return NextResponse.json({ error: 'Friend request not found' }, { status: 404 })
    }

    // Only the receiver can respond to a request
    if (friendship.receiverId !== currentUser.id) {
      return NextResponse.json({ error: 'You can only respond to requests sent to you' }, { status: 403 })
    }

    if (friendship.status !== 'PENDING') {
      return NextResponse.json({ error: 'This request has already been responded to' }, { status: 400 })
    }

    // Update the friendship status
    const newStatus = action === 'accept' ? 'ACCEPTED' : 'DECLINED'
    await prisma.friendship.update({
      where: { id: friendshipId },
      data: { status: newStatus },
    })

    return NextResponse.json({
      success: true,
      message: action === 'accept' ? 'Friend request accepted' : 'Friend request declined',
    })
  } catch (error) {
    console.error('Error responding to friend request:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
