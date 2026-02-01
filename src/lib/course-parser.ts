import * as cheerio from 'cheerio'
import { CBS_CATALOGUE_BASE_URL } from './constants'
import type { CourseLookupResult, MeetingTime, SectionInfo } from './types'

export async function fetchCourseData(
  courseCode: string,
  termName: string
): Promise<CourseLookupResult | null> {
  const url = `${CBS_CATALOGUE_BASE_URL}/${courseCode.toUpperCase()}`

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'CBS Classmates App (Educational Tool)',
        'Accept': 'text/html,application/xhtml+xml',
      },
      next: { revalidate: 3600 }, // Cache for 1 hour at fetch level
    })

    if (!response.ok) {
      console.error(`Course lookup failed: ${response.status} for ${courseCode}`)
      return null
    }

    const html = await response.text()
    return parseCoursePage(html, courseCode, termName)
  } catch (error) {
    console.error(`Error fetching course ${courseCode}:`, error)
    return null
  }
}

function parseCoursePage(
  html: string,
  courseCode: string,
  termName: string
): CourseLookupResult | null {
  const $ = cheerio.load(html)

  // Try to find course title - look for common patterns
  let title = ''
  let division = ''

  // Common patterns for course title on university pages
  // Pattern 1: Look for h1 or h2 with course name
  const h1Text = $('h1').first().text().trim()
  const h2Text = $('h2').first().text().trim()

  // Try to extract title from various possible elements
  if (h1Text && !h1Text.toLowerCase().includes('page not found')) {
    title = h1Text.replace(new RegExp(`^${courseCode}\\s*[-:]?\\s*`, 'i'), '').trim()
  } else if (h2Text) {
    title = h2Text.replace(new RegExp(`^${courseCode}\\s*[-:]?\\s*`, 'i'), '').trim()
  }

  // Look for division info
  const divisionMatch = $('body').text().match(/Division:\s*([^\n]+)/i)
  if (divisionMatch) {
    division = divisionMatch[1].trim()
  }

  // Parse sections for the specified term
  const sections: SectionInfo[] = []

  // Look for term-specific content
  // Common patterns: tables, divs with term names, etc.
  const termRegex = new RegExp(termName.replace(/\s+/g, '\\s*'), 'i')

  // Try to find sections in tables
  $('table').each((_, table) => {
    const tableText = $(table).text()

    // Check if this table relates to our term
    if (termRegex.test(tableText) || !termName) {
      $(table)
        .find('tr')
        .each((_, row) => {
          const cells = $(row).find('td, th')
          if (cells.length >= 2) {
            const rowText = $(row).text()

            // Look for section patterns like "B8154-001" or "B8154 - 001"
            const sectionMatch = rowText.match(
              new RegExp(`(${courseCode}\\s*-?\\s*\\d{3})`, 'i')
            )

            if (sectionMatch) {
              const sectionCode = sectionMatch[1].replace(/\s+/g, '')

              // Try to extract faculty
              let faculty = ''
              const facultyCell = cells
                .filter((_, cell) => {
                  const text = $(cell).text().toLowerCase()
                  return (
                    text.includes('instructor') ||
                    text.includes('faculty') ||
                    text.includes('professor')
                  )
                })
                .next()
              if (facultyCell.length) {
                faculty = facultyCell.text().trim()
              }

              // Try to extract meeting times
              const meetings = parseMeetings(rowText)

              // Avoid duplicates
              if (!sections.find((s) => s.sectionCode === sectionCode)) {
                sections.push({
                  sectionCode,
                  faculty: faculty || undefined,
                  meetings,
                })
              }
            }
          }
        })
    }
  })

  // If no sections found in tables, try other patterns
  if (sections.length === 0) {
    // Look for section info in divs or other elements
    $('div, p, li').each((_, el) => {
      const text = $(el).text()
      const sectionMatch = text.match(
        new RegExp(`(${courseCode}\\s*-?\\s*\\d{3})`, 'i')
      )

      if (sectionMatch && termRegex.test(text)) {
        const sectionCode = sectionMatch[1].replace(/\s+/g, '')
        const meetings = parseMeetings(text)

        if (!sections.find((s) => s.sectionCode === sectionCode)) {
          sections.push({
            sectionCode,
            meetings,
          })
        }
      }
    })
  }

  // If we couldn't find a title, the page might not exist or have different structure
  if (!title) {
    title = `Course ${courseCode}` // Fallback title
  }

  return {
    code: courseCode.toUpperCase(),
    title,
    division: division || undefined,
    sections,
  }
}

function parseMeetings(text: string): MeetingTime[] {
  const meetings: MeetingTime[] = []

  // Common patterns for meeting times:
  // "Monday 2:00 PM - 5:00 PM"
  // "M/W 10:00AM-11:30AM"
  // "TTh 9:00-10:30 AM Room 301"

  const dayPatterns = [
    { pattern: /\bMon(?:day)?s?\b/i, day: 'Monday' },
    { pattern: /\bTue(?:sday)?s?\b/i, day: 'Tuesday' },
    { pattern: /\bWed(?:nesday)?s?\b/i, day: 'Wednesday' },
    { pattern: /\bThu(?:rsday)?s?\b/i, day: 'Thursday' },
    { pattern: /\bFri(?:day)?s?\b/i, day: 'Friday' },
    { pattern: /\bSat(?:urday)?s?\b/i, day: 'Saturday' },
    { pattern: /\bSun(?:day)?s?\b/i, day: 'Sunday' },
    { pattern: /\bM\b/i, day: 'Monday' },
    { pattern: /\bT(?!h)\b/i, day: 'Tuesday' },
    { pattern: /\bW\b/i, day: 'Wednesday' },
    { pattern: /\bTh\b/i, day: 'Thursday' },
    { pattern: /\bF\b/i, day: 'Friday' },
  ]

  // Time pattern: captures start and end times
  const timePattern =
    /(\d{1,2}):?(\d{2})?\s*(AM|PM|am|pm)?\s*[-–to]+\s*(\d{1,2}):?(\d{2})?\s*(AM|PM|am|pm)?/gi

  // Room/location pattern
  const roomPattern = /(?:Room|Rm\.?|Location:?)\s*(\S+(?:\s+\S+)?)/i

  const timeMatches = [...text.matchAll(timePattern)]

  for (const match of timeMatches) {
    const startHour = match[1]
    const startMin = match[2] || '00'
    const startPeriod = match[3]?.toUpperCase() || ''
    const endHour = match[4]
    const endMin = match[5] || '00'
    const endPeriod = match[6]?.toUpperCase() || startPeriod

    // Determine AM/PM
    const finalStartPeriod = startPeriod || (parseInt(startHour) < 8 ? 'PM' : 'AM')
    const finalEndPeriod = endPeriod || finalStartPeriod

    const startTime = `${startHour}:${startMin} ${finalStartPeriod}`
    const endTime = `${endHour}:${endMin} ${finalEndPeriod}`

    // Find location
    const roomMatch = text.match(roomPattern)
    const location = roomMatch ? roomMatch[1] : undefined

    // Find days mentioned near this time
    const daysFound: string[] = []
    for (const { pattern, day } of dayPatterns) {
      if (pattern.test(text)) {
        daysFound.push(day)
      }
    }

    // If no days found, default to Monday
    const days = daysFound.length > 0 ? daysFound : ['Monday']

    for (const day of days) {
      // Avoid duplicates
      if (
        !meetings.find(
          (m) =>
            m.dayOfWeek === day &&
            m.startTime === startTime &&
            m.endTime === endTime
        )
      ) {
        meetings.push({
          dayOfWeek: day,
          startTime,
          endTime,
          location,
        })
      }
    }
  }

  return meetings
}

export function validateCourseCode(code: string): boolean {
  // CBS course codes are typically like B8154, B6301, etc.
  // Format: 1-2 letters followed by 4 digits
  return /^[A-Za-z]{1,2}\d{4}$/.test(code.trim())
}
