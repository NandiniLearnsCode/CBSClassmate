import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Starting seed...')

  // Create default term
  const term = await prisma.term.upsert({
    where: { name: 'Spring 2026' },
    update: {},
    create: {
      name: 'Spring 2026',
      startDate: new Date('2026-01-15'),
      endDate: new Date('2026-05-15'),
    },
  })
  console.log('Created term:', term.name)

  // Create demo courses
  const courses = [
    {
      code: 'B8154',
      title: 'Advanced Corporate Finance',
      division: 'Finance',
    },
    {
      code: 'B6301',
      title: 'Strategy Formulation',
      division: 'Management',
    },
    {
      code: 'B7201',
      title: 'Managerial Economics',
      division: 'Economics',
    },
    {
      code: 'B6101',
      title: 'Leadership',
      division: 'Management',
    },
    {
      code: 'B8310',
      title: 'Value Investing',
      division: 'Finance',
    },
  ]

  for (const courseData of courses) {
    await prisma.course.upsert({
      where: { code: courseData.code },
      update: {},
      create: courseData,
    })
  }
  console.log('Created', courses.length, 'demo courses')

  // Create sections for courses
  const b8154 = await prisma.course.findUnique({ where: { code: 'B8154' } })
  const b6301 = await prisma.course.findUnique({ where: { code: 'B6301' } })
  const b7201 = await prisma.course.findUnique({ where: { code: 'B7201' } })

  if (b8154) {
    await prisma.section.upsert({
      where: {
        courseId_termId_sectionCode: {
          courseId: b8154.id,
          termId: term.id,
          sectionCode: 'B8154-001',
        },
      },
      update: {},
      create: {
        courseId: b8154.id,
        termId: term.id,
        sectionCode: 'B8154-001',
        faculty: 'Prof. Johnson',
        meetings: [
          {
            dayOfWeek: 'Monday',
            startTime: '2:00 PM',
            endTime: '5:00 PM',
            location: 'Uris 301',
          },
        ],
      },
    })
  }

  if (b6301) {
    await prisma.section.upsert({
      where: {
        courseId_termId_sectionCode: {
          courseId: b6301.id,
          termId: term.id,
          sectionCode: 'B6301-001',
        },
      },
      update: {},
      create: {
        courseId: b6301.id,
        termId: term.id,
        sectionCode: 'B6301-001',
        faculty: 'Prof. Smith',
        meetings: [
          {
            dayOfWeek: 'Tuesday',
            startTime: '9:00 AM',
            endTime: '12:00 PM',
            location: 'Warren 311',
          },
          {
            dayOfWeek: 'Thursday',
            startTime: '9:00 AM',
            endTime: '12:00 PM',
            location: 'Warren 311',
          },
        ],
      },
    })
  }

  if (b7201) {
    await prisma.section.upsert({
      where: {
        courseId_termId_sectionCode: {
          courseId: b7201.id,
          termId: term.id,
          sectionCode: 'B7201-001',
        },
      },
      update: {},
      create: {
        courseId: b7201.id,
        termId: term.id,
        sectionCode: 'B7201-001',
        faculty: 'Prof. Williams',
        meetings: [
          {
            dayOfWeek: 'Wednesday',
            startTime: '1:00 PM',
            endTime: '4:00 PM',
            location: 'Kravis 690',
          },
        ],
      },
    })
  }

  console.log('Created demo sections')

  // Note: Demo users need to be created through Supabase Auth
  // The seed script only creates the database records
  // For testing, create users manually through the app

  console.log(`
===========================================
Seed completed successfully!

To test the app:
1. Create users through the signup flow (only @gsb.columbia.edu emails)
2. Or configure Supabase to allow test emails

Demo data created:
- Term: Spring 2026
- Courses: ${courses.map((c) => c.code).join(', ')}
- Sections with meeting times

For local development testing:
1. You can temporarily modify ALLOWED_EMAIL_DOMAIN in constants.ts
2. Or use Supabase to create test users with @gsb.columbia.edu emails
===========================================
  `)
}

main()
  .catch((e) => {
    console.error('Seed error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
