import { NextRequest, NextResponse } from 'next/server'
import { getServerUser } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { fetchCourseData, validateCourseCode } from '@/lib/course-parser'
import { COURSE_CACHE_TTL_MS, DEFAULT_TERM, CBS_CATALOGUE_BASE_URL } from '@/lib/constants'

// Simple in-memory rate limiting
const rateLimitMap = new Map<string, { count: number; resetTime: number }>()

function checkRateLimit(userId: string): boolean {
  const now = Date.now()
  const windowMs = 60 * 1000 // 1 minute window
  const maxRequests = 10

  const userLimit = rateLimitMap.get(userId)

  if (!userLimit || now > userLimit.resetTime) {
    rateLimitMap.set(userId, { count: 1, resetTime: now + windowMs })
    return true
  }

  if (userLimit.count >= maxRequests) {
    return false
  }

  userLimit.count++
  return true
}

// GET /api/courses/lookup - Lookup course from CBS catalogue
export async function GET(request: NextRequest) {
  try {
    const supabaseUser = await getServerUser()
    if (!supabaseUser?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const code = searchParams.get('code')
    const term = searchParams.get('term') || DEFAULT_TERM

    if (!code) {
      return NextResponse.json({ error: 'Course code is required' }, { status: 400 })
    }

    const courseCode = code.toUpperCase().trim()

    // Validate course code format
    if (!validateCourseCode(courseCode)) {
      return NextResponse.json({
        error: 'Invalid course code format. Expected format: B8154 (1-2 letters followed by 4 digits)'
      }, { status: 400 })
    }

    // Rate limiting
    const user = await prisma.user.findUnique({
      where: { email: supabaseUser.email.toLowerCase() },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    if (!checkRateLimit(user.id)) {
      return NextResponse.json({
        error: 'Too many requests. Please wait a moment before trying again.'
      }, { status: 429 })
    }

    // Check cache first
    const cached = await prisma.courseLookupCache.findUnique({
      where: {
        courseCode_termName: {
          courseCode,
          termName: term,
        },
      },
    })

    if (cached && cached.lastFetchedAt > new Date(Date.now() - COURSE_CACHE_TTL_MS)) {
      return NextResponse.json({
        source: 'cache',
        data: cached.data,
      })
    }

    // Fetch from CBS catalogue
    const courseData = await fetchCourseData(courseCode, term)

    if (!courseData) {
      return NextResponse.json({
        error: 'Course not found or unable to fetch course data. You can still add it manually.',
        manualEntry: true,
      }, { status: 404 })
    }

    // Update or create cache
    await prisma.courseLookupCache.upsert({
      where: {
        courseCode_termName: {
          courseCode,
          termName: term,
        },
      },
      update: {
        data: courseData as object,
        lastFetchedAt: new Date(),
      },
      create: {
        courseCode,
        termName: term,
        data: courseData as object,
      },
    })

    // Also update the main courses table
    await prisma.course.upsert({
      where: { code: courseCode },
      update: {
        title: courseData.title,
        division: courseData.division,
        sourceUrl: `${CBS_CATALOGUE_BASE_URL}/${courseCode}`,
        lastFetchedAt: new Date(),
      },
      create: {
        code: courseCode,
        title: courseData.title,
        division: courseData.division,
        sourceUrl: `${CBS_CATALOGUE_BASE_URL}/${courseCode}`,
        lastFetchedAt: new Date(),
      },
    })

    return NextResponse.json({
      source: 'fresh',
      data: courseData,
    })
  } catch (error) {
    console.error('Error looking up course:', error)
    return NextResponse.json({
      error: 'Internal server error. You can still add the course manually.',
      manualEntry: true,
    }, { status: 500 })
  }
}
