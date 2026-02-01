# CBS Classmates

A friends-only schedule sharing app for Columbia Business School students. See which classes your friends are taking, compare schedules, and find common free time.

## Features

- **CBS-Only Access**: Restricted to @gsb.columbia.edu email addresses
- **Friends-Only**: No public directory - connect only by inviting specific emails
- **Privacy-First**: Schedules are private by default, share only what you choose
- **Per-Class Privacy**: Control visibility for each class individually
- **Course Lookup**: Search the CBS course catalogue by code
- **Classmates View**: See which friends are in your classes
- **Overlap Planner**: Compare schedules and find common free time

## Tech Stack

- **Framework**: Next.js 14 (App Router) + TypeScript
- **Styling**: Tailwind CSS
- **Database**: PostgreSQL via Supabase
- **ORM**: Prisma
- **Auth**: Supabase Auth (Magic Links)

## Prerequisites

- Node.js 18+
- npm or yarn
- Supabase account (free tier works)

## Setup

### 1. Clone and Install

```bash
git clone <repository-url>
cd CBSClassmate
npm install
```

### 2. Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Wait for the project to be ready
3. Go to Settings > API to find your keys

### 3. Configure Environment

Create a `.env` file in the project root:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# Database (from Supabase Dashboard > Settings > Database)
DATABASE_URL=postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
ALLOWED_EMAIL_DOMAIN=gsb.columbia.edu
```

### 4. Configure Supabase Auth

1. In Supabase Dashboard, go to Authentication > Providers
2. Enable **Email** provider
3. Configure settings:
   - Enable "Email OTP" (magic links)
   - Set "Site URL" to your app URL
   - Add `http://localhost:3000/auth/callback` to "Redirect URLs"

### 5. Set Up Database

```bash
# Generate Prisma client
npx prisma generate

# Push schema to database
npx prisma db push

# (Optional) Seed demo data
npm run db:seed
```

### 6. Run the App

```bash
# Development
npm run dev

# Production
npm run build
npm run start
```

Visit `http://localhost:3000` to access the app.

## Deployment on Replit

### 1. Create Replit Project

1. Create a new Replit from GitHub or import this code
2. Set the run command to `npm run start`

### 2. Set Secrets

In Replit Secrets, add all environment variables from your `.env` file:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `DATABASE_URL`
- `NEXT_PUBLIC_APP_URL` (set to your Replit URL)
- `ALLOWED_EMAIL_DOMAIN`

### 3. Configure Supabase for Replit

1. Add your Replit URL to Supabase Auth redirect URLs:
   - `https://your-project.replit.app/auth/callback`

### 4. Build and Run

```bash
npm install
npx prisma generate
npx prisma db push
npm run build
npm run start
```

## Project Structure

```
src/
├── app/
│   ├── (auth)/           # Login, signup pages
│   ├── (dashboard)/      # Protected pages
│   │   ├── schedule/     # My Schedule
│   │   ├── friends/      # Friends list, profiles, overlap
│   │   ├── classmates/   # Classmates by course
│   │   └── settings/     # User settings
│   ├── api/              # API routes
│   │   ├── friends/      # Friend requests, schedule
│   │   ├── schedule/     # Enrollment CRUD
│   │   ├── courses/      # Course lookup, classmates
│   │   └── user/         # User settings
│   └── auth/callback/    # Supabase auth callback
├── components/           # Reusable components
├── lib/                  # Utilities, types, clients
│   ├── prisma.ts         # Prisma client
│   ├── supabase/         # Supabase clients
│   ├── course-parser.ts  # CBS catalogue parser
│   ├── constants.ts      # App constants
│   ├── types.ts          # TypeScript types
│   └── utils.ts          # Utility functions
└── middleware.ts         # Auth middleware
```

## API Routes

### Friends

- `GET /api/friends` - List friends and pending requests
- `POST /api/friends/invite` - Send friend request
- `POST /api/friends/respond` - Accept/decline request
- `GET /api/friends/[friendId]/schedule` - View friend's shared schedule
- `GET /api/friends/[friendId]/overlap` - Compare schedules

### Schedule

- `GET /api/schedule` - Get my schedule
- `POST /api/schedule` - Add enrollment
- `PATCH /api/schedule/[enrollmentId]` - Update visibility
- `DELETE /api/schedule/[enrollmentId]` - Remove enrollment

### Courses

- `GET /api/courses/lookup?code=B8154` - Lookup course from catalogue
- `GET /api/courses/[courseCode]/friends` - Get friends in course

### User

- `GET /api/user/settings` - Get user settings
- `PATCH /api/user/settings` - Update settings

## Privacy Model

1. **Domain Restriction**: Only @gsb.columbia.edu emails can access the app
2. **No Discovery**: Users can only connect by knowing someone's email
3. **Private by Default**: All classes are private until explicitly shared
4. **Granular Control**: Each class has independent visibility settings
5. **Time Privacy**: Meeting times can be hidden even when sharing a class
6. **Server-Side Enforcement**: All privacy rules enforced on the backend

## Development Notes

### Testing Locally

For local development, you may want to:

1. Use test emails with @gsb.columbia.edu domain
2. Create test users in Supabase Auth directly
3. Temporarily modify `ALLOWED_EMAIL_DOMAIN` in `src/lib/constants.ts`

### Course Catalogue

The app fetches course data from `https://courses.business.columbia.edu/[courseCode]`. Results are cached for 24 hours. If lookup fails, users can add courses manually.

### Rate Limiting

- Course lookups: 10 per minute per user
- Friend invites: 20 per hour per user

## License

MIT
