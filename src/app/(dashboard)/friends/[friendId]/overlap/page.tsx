'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, BookOpen, Clock, Calendar } from 'lucide-react'
import { DAYS_OF_WEEK } from '@/lib/constants'

interface FriendProfile {
  id: string
  name: string | null
  email: string
}

interface SharedClass {
  courseCode: string
  courseTitle: string
  bothShareTimes: boolean
  mySection?: string
  friendSection?: string
}

interface FreeBlock {
  dayOfWeek: string
  startTime: string
  endTime: string
}

export default function OverlapPage() {
  const params = useParams()
  const router = useRouter()
  const friendId = params.friendId as string

  const [friend, setFriend] = useState<FriendProfile | null>(null)
  const [sharedClasses, setSharedClasses] = useState<SharedClass[]>([])
  const [freeBlocks, setFreeBlocks] = useState<FreeBlock[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchOverlap = useCallback(async () => {
    try {
      const response = await fetch(`/api/friends/${friendId}/overlap`)
      const data = await response.json()

      if (response.ok) {
        setFriend(data.friend)
        setSharedClasses(data.sharedClasses)
        setFreeBlocks(data.commonFreeBlocks)
      } else {
        setError(data.error || 'Failed to load overlap')
      }
    } catch {
      setError('Failed to load overlap')
    } finally {
      setLoading(false)
    }
  }, [friendId])

  useEffect(() => {
    fetchOverlap()
  }, [fetchOverlap])

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cbs-blue mx-auto"></div>
        <p className="text-gray-600 mt-2">Calculating overlap...</p>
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

  // Group free blocks by day
  const freeBlocksByDay: Record<string, FreeBlock[]> = {}
  for (const day of DAYS_OF_WEEK) {
    freeBlocksByDay[day] = freeBlocks.filter((fb) => fb.dayOfWeek === day)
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
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Schedule Overlap</h1>
          <p className="text-gray-600">
            Comparing schedules with {friend?.name || friend?.email}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Shared Classes */}
        <section>
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-cbs-blue" />
            Shared Classes ({sharedClasses.length})
          </h2>

          {sharedClasses.length === 0 ? (
            <div className="card text-center py-8">
              <p className="text-gray-600">No shared classes found</p>
            </div>
          ) : (
            <div className="space-y-3">
              {sharedClasses.map((cls, idx) => (
                <div key={idx} className="card">
                  <h3 className="font-semibold text-gray-900">{cls.courseCode}</h3>
                  <p className="text-gray-700 text-sm">{cls.courseTitle}</p>
                  <div className="mt-2 text-xs text-gray-500 space-y-1">
                    {cls.mySection && <p>Your section: {cls.mySection}</p>}
                    {cls.friendSection && <p>Their section: {cls.friendSection}</p>}
                    {cls.bothShareTimes && (
                      <p className="text-green-600">Both sharing meeting times</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Common Free Time */}
        <section>
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-green-600" />
            Common Free Time
          </h2>

          {freeBlocks.length === 0 ? (
            <div className="card text-center py-8">
              <Calendar className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-600 text-sm">
                Free time comparison requires both users to share meeting times
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {DAYS_OF_WEEK.map((day) => {
                const dayBlocks = freeBlocksByDay[day]
                if (dayBlocks.length === 0) return null

                return (
                  <div key={day} className="card">
                    <h3 className="font-medium text-gray-900 mb-2">{day}</h3>
                    <div className="space-y-1">
                      {dayBlocks.map((block, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-2 text-sm text-gray-600"
                        >
                          <div className="w-2 h-2 rounded-full bg-green-500"></div>
                          {block.startTime} - {block.endTime}
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
