import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { ALLOWED_EMAIL_DOMAIN } from './constants'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function isValidCBSEmail(email: string): boolean {
  if (!email) return false
  const normalizedEmail = email.toLowerCase().trim()
  return normalizedEmail.endsWith(`@${ALLOWED_EMAIL_DOMAIN}`)
}

export function validateCBSEmail(email: string): { valid: boolean; error?: string } {
  if (!email) {
    return { valid: false, error: 'Email is required' }
  }

  const normalizedEmail = email.toLowerCase().trim()

  // Basic email format check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(normalizedEmail)) {
    return { valid: false, error: 'Please enter a valid email address' }
  }

  if (!normalizedEmail.endsWith(`@${ALLOWED_EMAIL_DOMAIN}`)) {
    return {
      valid: false,
      error: `Only @${ALLOWED_EMAIL_DOMAIN} email addresses are allowed. This app is exclusively for CBS students.`
    }
  }

  return { valid: true }
}

export function generateInviteToken(): string {
  const array = new Uint8Array(32)
  crypto.getRandomValues(array)
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('')
}

export function formatTime(time: string): string {
  // Convert 24-hour time to 12-hour format
  const [hours, minutes] = time.split(':').map(Number)
  const period = hours >= 12 ? 'PM' : 'AM'
  const displayHours = hours % 12 || 12
  return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`
}

export function parseTime(timeStr: string): { hours: number; minutes: number } | null {
  // Handle various time formats
  const match = timeStr.match(/(\d{1,2}):?(\d{2})?\s*(AM|PM|am|pm)?/)
  if (!match) return null

  let hours = parseInt(match[1], 10)
  const minutes = parseInt(match[2] || '0', 10)
  const period = match[3]?.toUpperCase()

  if (period === 'PM' && hours !== 12) hours += 12
  if (period === 'AM' && hours === 12) hours = 0

  return { hours, minutes }
}

export function getTimeSlotPosition(time: string, startHour: number = 8): number {
  const parsed = parseTime(time)
  if (!parsed) return 0
  return (parsed.hours - startHour) * 60 + parsed.minutes
}

export function getDurationMinutes(startTime: string, endTime: string): number {
  const start = parseTime(startTime)
  const end = parseTime(endTime)
  if (!start || !end) return 60

  return (end.hours * 60 + end.minutes) - (start.hours * 60 + start.minutes)
}

export function getInitials(name: string | null | undefined): string {
  if (!name) return '?'
  return name
    .split(' ')
    .map(part => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str
  return str.slice(0, length) + '...'
}
