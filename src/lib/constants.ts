// Domain restriction for CBS emails
export const ALLOWED_EMAIL_DOMAIN = 'gsb.columbia.edu'

// Default term
export const DEFAULT_TERM = 'Spring 2026'

// Course catalogue base URL
export const CBS_CATALOGUE_BASE_URL = 'https://courses.business.columbia.edu'

// Cache TTL for course lookups (24 hours in milliseconds)
export const COURSE_CACHE_TTL_MS = 24 * 60 * 60 * 1000

// Rate limiting settings
export const RATE_LIMIT = {
  COURSE_LOOKUPS_PER_MINUTE: 10,
  FRIEND_INVITES_PER_HOUR: 20,
}

// Days of the week for schedule display
export const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const

// Time slots for schedule grid (8 AM to 10 PM)
export const TIME_SLOTS = Array.from({ length: 15 }, (_, i) => {
  const hour = i + 8
  return {
    hour,
    label: hour <= 12 ? `${hour}:00 AM` : `${hour - 12}:00 PM`,
  }
})
