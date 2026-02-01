import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/invite/validate - Validate an invite token
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const token = searchParams.get('token')

    if (!token) {
      return NextResponse.json({ valid: false, error: 'Token is required' })
    }

    const invite = await prisma.inviteToken.findUnique({
      where: { token },
      include: {
        inviter: { select: { email: true, name: true } },
      },
    })

    if (!invite) {
      return NextResponse.json({ valid: false, error: 'Invalid token' })
    }

    if (invite.used) {
      return NextResponse.json({ valid: false, error: 'Token already used' })
    }

    if (invite.expiresAt < new Date()) {
      return NextResponse.json({ valid: false, expired: true, error: 'Token expired' })
    }

    return NextResponse.json({
      valid: true,
      inviterEmail: invite.inviter.email,
      inviterName: invite.inviter.name,
      inviteeEmail: invite.inviteeEmail,
    })
  } catch (error) {
    console.error('Error validating invite:', error)
    return NextResponse.json({ valid: false, error: 'Internal server error' })
  }
}
