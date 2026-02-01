'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Calendar, BookOpen, Clock } from 'lucide-react'
import Link from 'next/link'
import type { SharedEnrollment } from '@/lib/types'

interface FriendProfile {
  id: string
  name: string | null
  email: string
}

export default function FriendSchedulePage() {
  const params = useParams()
  const router = useRouter()
  const friendId = params.friendId as string

  const [friend, setFriend] = useState<FriendProfile | null>(null)
  const [schedule, setSchedule] = useState<SharedEnrollment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchFriendSchedule = useCallback(async () => {
    try {
      const response = await fetch(`/api/friends/${friendId}/schedule`)
      const data = await response.json()

      if (response.ok) {
        setFriend(data.friend)
        setSchedule(data.schedule)
      } else {
        setError(data.error || 'Failed to load friend schedule')
      }
    } catch {
      setError('Failed to load friend schedule')
    } finally {
      setLoading(false)
    }
  }, [friendId])

  useEffect(() => {
    fetchFriendSchedule()
  }, [fetchFriendSchedule])

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cbs-blue mx-auto"></div>
        <p className="text-gray-600 mt-2">Loading friend schedule...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600 mb-4">{error}</p>
        <button onClick={() => router.back()} className="btn-secondary">
          Go Back
        </button>
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => router.back()}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-cbs-blue text-white flex items-center justify-center text-lg font-medium">
            {friend?.name?.[0]?.toUpperCase() || friend?.email[0].toUpperCase()}
          </div>
          <div>
            {friend?.name && (
              <h1 className="text-2xl font-bold text-gray-900">{friend.name}</h1>
            )}
            <p className="text-gray-600">{friend?.email}</p>
          </div>
        </div>
      </div>

      {/* Schedule */}
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-cbs-blue" />
          Shared Schedule
        </h2>

        {schedule.length === 0 ? (
          <div className="card text-center py-12">
            <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No shared classes</h3>
            <p className="text-gray-600">
              {friend?.name || 'This friend'} hasn&apos;t shared any classes yet
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {schedule.map((enrollment, idx) => (
              <div key={idx} className="card">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-gray-900">
                        {enrollment.courseCode}
                      </h3>
                      <Link
                        href={`/classmates?course=${enrollment.courseCode}`}
                        className="text-xs text-cbs-blue hover:underline"
                      >
                        View classmates
                      </Link>
                    </div>
                    <p className="text-gray-700 mt-1">{enrollment.courseTitle}</p>

                    {enrollment.sectionCode && (
                      <p className="text-sm text-gray-600 mt-2">
                        Section: {enrollment.sectionCode}
                      </p>
                    )}
                    {enrollment.faculty && (
                      <p className="text-sm text-gray-600">
                        Instructor: {enrollment.faculty}
                      </p>
                    )}
                  </div>
                </div>

                {enrollment.meetings && enrollment.meetings.length > 0 && (
                  <div className="mt-4 pt-4 border-t">
                    <h4 className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      Meeting Times
                    </h4>
                    <div className="space-y-1">
                      {enrollment.meetings.map((meeting, midx) => (
                        <p key={midx} className="text-sm text-gray-600">
                          {meeting.dayOfWeek} {meeting.startTime} - {meeting.endTime}
                          {meeting.location && ` @ ${meeting.location}`}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Overlap View Link */}
      {schedule.length > 0 && (
        <div className="card bg-cbs-blue bg-opacity-5 border-cbs-blue">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-gray-900">Compare Schedules</h3>
              <p className="text-sm text-gray-600">
                See shared classes and find common free time
              </p>
            </div>
            <Link
              href={`/friends/${friendId}/overlap`}
              className="btn-primary"
            >
              View Overlap
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
