// Define types locally instead of importing from @prisma/client
// These match the Prisma schema enums
export type EnrollmentVisibility = 'PRIVATE' | 'FRIENDS'
export type FriendshipStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED'

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
}

// Meeting time structure
export interface MeetingTime {
  dayOfWeek: string
  startTime: string
  endTime: string
  location?: string
  dateRange?: string
}

// Course lookup result
export interface CourseLookupResult {
  code: string
  title: string
  division?: string
  sections: SectionInfo[]
}

export interface SectionInfo {
  sectionCode: string
  faculty?: string
  meetings: MeetingTime[]
}

// User-related types
export interface UserProfile {
  id: string
  email: string
  name: string | null
  defaultVisibility: EnrollmentVisibility
}

// Friend-related types
export interface FriendWithProfile {
  id: string
  friendId: string
  email: string
  name: string | null
  status: FriendshipStatus
  createdAt: Date
}

export interface PendingRequest {
  id: string
  type: 'incoming' | 'outgoing'
  email: string
  name: string | null
  createdAt: Date
}

// Schedule-related types
export interface EnrollmentWithDetails {
  id: string
  userId: string
  visibility: EnrollmentVisibility
  shareTimes: boolean
  course: {
    id: string
    code: string
    title: string
    division: string | null
  }
  term: {
    id: string
    name: string
  }
  section: {
    id: string
    sectionCode: string
    faculty: string | null
    meetings: MeetingTime[] | null
  } | null
}

// For displaying friend's shared schedule
export interface SharedEnrollment {
  courseCode: string
  courseTitle: string
  sectionCode?: string
  faculty?: string
  meetings?: MeetingTime[]
}

// Classmates view
export interface ClassmateInfo {
  id: string
  name: string | null
  email: string
  sectionCode?: string
}

// Overlap planner types
export interface TimeBlock {
  dayOfWeek: string
  startTime: string
  endTime: string
}

export interface OverlapResult {
  sharedClasses: {
    courseCode: string
    courseTitle: string
    bothShareTimes: boolean
    mySection?: string
    friendSection?: string
  }[]
  commonFreeBlocks: TimeBlock[]
}

// Cookie types for Supabase SSR
export interface CookieToSet {
  name: string
  value: string
  options?: Record<string, unknown>
}
