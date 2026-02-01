import { NextResponse } from 'next/server'
import { getServerUser } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'

// GET /api/friends - List all friends and pending requests
export async function GET() {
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

    // Get all friendships involving this user
    const friendships = await prisma.friendship.findMany({
      where: {
        OR: [
          { requesterId: user.id },
          { receiverId: user.id },
        ],
      },
      include: {
        requester: { select: { id: true, email: true, name: true } },
        receiver: { select: { id: true, email: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    })

    // Separate into accepted friends, incoming requests, and outgoing requests
    const friends = []
    const incomingRequests = []
    const outgoingRequests = []

    for (const friendship of friendships) {
      const isRequester = friendship.requesterId === user.id
      const friend = isRequester ? friendship.receiver : friendship.requester

      if (friendship.status === 'ACCEPTED') {
        friends.push({
          id: friendship.id,
          friendId: friend.id,
          email: friend.email,
          name: friend.name,
          status: friendship.status,
          createdAt: friendship.createdAt,
        })
      } else if (friendship.status === 'PENDING') {
        if (isRequester) {
          outgoingRequests.push({
            id: friendship.id,
            type: 'outgoing',
            email: friend.email,
            name: friend.name,
            createdAt: friendship.createdAt,
          })
        } else {
          incomingRequests.push({
            id: friendship.id,
            type: 'incoming',
            email: friend.email,
            name: friend.name,
            createdAt: friendship.createdAt,
          })
        }
      }
    }

    return NextResponse.json({
      friends,
      incomingRequests,
      outgoingRequests,
    })
  } catch (error) {
    console.error('Error fetching friends:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
