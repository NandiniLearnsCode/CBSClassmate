import { NextRequest, NextResponse } from 'next/server'
import { getServerUser } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { validateCBSEmail, generateInviteToken } from '@/lib/utils'

// POST /api/friends/invite - Send a friend request
export async function POST(request: NextRequest) {
  try {
    const supabaseUser = await getServerUser()
    if (!supabaseUser?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { email } = body

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    // Validate CBS email
    const validation = validateCBSEmail(email)
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 })
    }

    const normalizedEmail = email.toLowerCase().trim()

    // Can't invite yourself
    if (normalizedEmail === supabaseUser.email.toLowerCase()) {
      return NextResponse.json({ error: 'You cannot invite yourself' }, { status: 400 })
    }

    // Get current user
    const currentUser = await prisma.user.findUnique({
      where: { email: supabaseUser.email.toLowerCase() },
    })

    if (!currentUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Check if invited user exists
    const invitedUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    })

    // Check for existing friendship
    const existingFriendship = await prisma.friendship.findFirst({
      where: {
        OR: [
          { requesterId: currentUser.id, receiver: { email: normalizedEmail } },
          { requester: { email: normalizedEmail }, receiverId: currentUser.id },
        ],
      },
    })

    if (existingFriendship) {
      if (existingFriendship.status === 'ACCEPTED') {
        return NextResponse.json({ error: 'You are already friends with this person' }, { status: 400 })
      }
      if (existingFriendship.status === 'PENDING') {
        return NextResponse.json({ error: 'A friend request already exists' }, { status: 400 })
      }
      if (existingFriendship.status === 'DECLINED') {
        // Allow re-sending after decline - update the existing one
        await prisma.friendship.update({
          where: { id: existingFriendship.id },
          data: { status: 'PENDING', requesterId: currentUser.id, receiverId: invitedUser?.id || existingFriendship.receiverId },
        })
        return NextResponse.json({ success: true, message: 'Friend request sent' })
      }
    }

    if (invitedUser) {
      // User exists - create friendship directly
      await prisma.friendship.create({
        data: {
          requesterId: currentUser.id,
          receiverId: invitedUser.id,
          status: 'PENDING',
        },
      })

      return NextResponse.json({ success: true, message: 'Friend request sent' })
    } else {
      // User doesn't exist - create an invite token
      const token = generateInviteToken()
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days

      // Create a placeholder user for the invitation
      const placeholderUser = await prisma.user.create({
        data: {
          email: normalizedEmail,
          name: null,
        },
      })

      // Create the friendship (pending)
      await prisma.friendship.create({
        data: {
          requesterId: currentUser.id,
          receiverId: placeholderUser.id,
          status: 'PENDING',
        },
      })

      // Create invite token
      await prisma.inviteToken.create({
        data: {
          token,
          inviterEmail: currentUser.email,
          inviteeEmail: normalizedEmail,
          expiresAt,
        },
      })

      // Generate invite link
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
      const inviteLink = `${baseUrl}/invite?token=${token}`

      return NextResponse.json({
        success: true,
        message: 'Invite link generated',
        inviteLink,
        userExists: false,
      })
    }
  } catch (error) {
    console.error('Error inviting friend:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
