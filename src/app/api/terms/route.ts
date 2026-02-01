import { NextRequest, NextResponse } from 'next/server'
import { getServerUser } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { DEFAULT_TERM } from '@/lib/constants'

// GET /api/terms - Get all terms
export async function GET() {
  try {
    const supabaseUser = await getServerUser()
    if (!supabaseUser?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    let terms = await prisma.term.findMany({
      orderBy: { name: 'desc' },
    })

    // Ensure default term exists
    if (!terms.find((t: { name: string }) => t.name === DEFAULT_TERM)) {
      const newTerm = await prisma.term.create({
        data: { name: DEFAULT_TERM },
      })
      terms = [newTerm, ...terms]
    }

    return NextResponse.json({ terms })
  } catch (error) {
    console.error('Error fetching terms:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/terms - Create a new term
export async function POST(request: NextRequest) {
  try {
    const supabaseUser = await getServerUser()
    if (!supabaseUser?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { name, startDate, endDate } = body

    if (!name) {
      return NextResponse.json({ error: 'Term name is required' }, { status: 400 })
    }

    // Check if term already exists
    const existing = await prisma.term.findUnique({
      where: { name },
    })

    if (existing) {
      return NextResponse.json({ error: 'Term already exists' }, { status: 400 })
    }

    const term = await prisma.term.create({
      data: {
        name,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
      },
    })

    return NextResponse.json({ term })
  } catch (error) {
    console.error('Error creating term:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
