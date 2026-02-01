import { NextRequest, NextResponse } from 'next/server'
import { getServerUser } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'

// GET /api/user/settings - Get user settings
export async function GET() {
  try {
    const supabaseUser = await getServerUser()
    if (!supabaseUser?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { email: supabaseUser.email.toLowerCase() },
      select: {
        id: true,
        email: true,
        name: true,
        defaultVisibility: true,
      },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    return NextResponse.json({ user })
  } catch (error) {
    console.error('Error fetching user settings:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PATCH /api/user/settings - Update user settings
export async function PATCH(request: NextRequest) {
  try {
    const supabaseUser = await getServerUser()
    if (!supabaseUser?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { name, defaultVisibility } = body

    const user = await prisma.user.findUnique({
      where: { email: supabaseUser.email.toLowerCase() },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const updateData: { name?: string; defaultVisibility?: 'PRIVATE' | 'FRIENDS' } = {}

    if (name !== undefined) {
      updateData.name = name
    }

    if (defaultVisibility !== undefined) {
      if (!['PRIVATE', 'FRIENDS'].includes(defaultVisibility)) {
        return NextResponse.json({ error: 'Invalid visibility value' }, { status: 400 })
      }
      updateData.defaultVisibility = defaultVisibility
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        defaultVisibility: true,
      },
    })

    return NextResponse.json({ user: updatedUser })
  } catch (error) {
    console.error('Error updating user settings:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
