'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, Calendar, List, Eye, EyeOff, Clock, Trash2, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { DEFAULT_TERM, DAYS_OF_WEEK } from '@/lib/constants'
import type { MeetingTime } from '@/lib/types'

interface Enrollment {
  id: string
  visibility: 'PRIVATE' | 'FRIENDS'
  shareTimes: boolean
  course: {
    id: string
    code: string
    title: string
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

interface Term {
  id: string
  name: string
}

type View = 'list' | 'grid'

export default function SchedulePage() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [terms, setTerms] = useState<Term[]>([])
  const [selectedTermId, setSelectedTermId] = useState<string>('')
  const [view, setView] = useState<View>('list')
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)

  const fetchSchedule = useCallback(async () => {
    try {
      const url = selectedTermId
        ? `/api/schedule?termId=${selectedTermId}`
        : '/api/schedule'
      const response = await fetch(url)
      const data = await response.json()
      if (data.enrollments) {
        setEnrollments(data.enrollments)
      }
    } catch (error) {
      console.error('Error fetching schedule:', error)
    } finally {
      setLoading(false)
    }
  }, [selectedTermId])

  const fetchTerms = useCallback(async () => {
    try {
      const response = await fetch('/api/terms')
      const data = await response.json()
      if (data.terms) {
        setTerms(data.terms)
        // Set default term
        const defaultTerm = data.terms.find((t: Term) => t.name === DEFAULT_TERM)
        if (defaultTerm && !selectedTermId) {
          setSelectedTermId(defaultTerm.id)
        }
      }
    } catch (error) {
      console.error('Error fetching terms:', error)
    }
  }, [selectedTermId])

  useEffect(() => {
    fetchTerms()
  }, [fetchTerms])

  useEffect(() => {
    if (selectedTermId) {
      fetchSchedule()
    }
  }, [selectedTermId, fetchSchedule])

  const handleUpdateEnrollment = async (
    enrollmentId: string,
    updates: { visibility?: 'PRIVATE' | 'FRIENDS'; shareTimes?: boolean }
  ) => {
    try {
      const response = await fetch(`/api/schedule/${enrollmentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })

      if (response.ok) {
        fetchSchedule()
      }
    } catch (error) {
      console.error('Error updating enrollment:', error)
    }
  }

  const handleDeleteEnrollment = async (enrollmentId: string) => {
    if (!confirm('Are you sure you want to remove this class from your schedule?')) {
      return
    }

    try {
      const response = await fetch(`/api/schedule/${enrollmentId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        fetchSchedule()
      }
    } catch (error) {
      console.error('Error deleting enrollment:', error)
    }
  }

  const filteredEnrollments = selectedTermId
    ? enrollments.filter((e) => e.term.id === selectedTermId)
    : enrollments

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Schedule</h1>
          <p className="text-gray-600 mt-1">Manage your classes and privacy settings</p>
        </div>

        <div className="flex items-center gap-4">
          {/* Term selector */}
          <select
            value={selectedTermId}
            onChange={(e) => setSelectedTermId(e.target.value)}
            className="input-field w-48"
          >
            {terms.map((term) => (
              <option key={term.id} value={term.id}>
                {term.name}
              </option>
            ))}
          </select>

          {/* View toggle */}
          <div className="flex items-center bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setView('list')}
              className={cn(
                'p-2 rounded',
                view === 'list' ? 'bg-white shadow-sm' : 'hover:bg-gray-200'
              )}
            >
              <List className="w-5 h-5" />
            </button>
            <button
              onClick={() => setView('grid')}
              className={cn(
                'p-2 rounded',
                view === 'grid' ? 'bg-white shadow-sm' : 'hover:bg-gray-200'
              )}
            >
              <Calendar className="w-5 h-5" />
            </button>
          </div>

          {/* Add class button */}
          <button
            onClick={() => setShowAddModal(true)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Add Class
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cbs-blue mx-auto"></div>
          <p className="text-gray-600 mt-2">Loading schedule...</p>
        </div>
      ) : filteredEnrollments.length === 0 ? (
        <div className="card text-center py-12">
          <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No classes yet</h3>
          <p className="text-gray-600 mb-4">Add classes to your schedule to get started</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="btn-primary inline-flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Add Your First Class
          </button>
        </div>
      ) : view === 'list' ? (
        <ListView
          enrollments={filteredEnrollments}
          onUpdate={handleUpdateEnrollment}
          onDelete={handleDeleteEnrollment}
        />
      ) : (
        <GridView enrollments={filteredEnrollments} />
      )}

      {/* Add Class Modal */}
      {showAddModal && (
        <AddClassModal
          termId={selectedTermId}
          onClose={() => setShowAddModal(false)}
          onAdded={() => {
            setShowAddModal(false)
            fetchSchedule()
          }}
        />
      )}
    </div>
  )
}

function ListView({
  enrollments,
  onUpdate,
  onDelete,
}: {
  enrollments: Enrollment[]
  onUpdate: (id: string, updates: { visibility?: 'PRIVATE' | 'FRIENDS'; shareTimes?: boolean }) => void
  onDelete: (id: string) => void
}) {
  return (
    <div className="space-y-4">
      {enrollments.map((enrollment) => (
        <div key={enrollment.id} className="card">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-gray-900">{enrollment.course.code}</h3>
                {enrollment.visibility === 'FRIENDS' ? (
                  <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                    Shared
                  </span>
                ) : (
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                    Private
                  </span>
                )}
              </div>
              <p className="text-gray-700 mt-1">{enrollment.course.title}</p>

              {enrollment.section && (
                <div className="mt-2 text-sm text-gray-600">
                  <p>Section: {enrollment.section.sectionCode}</p>
                  {enrollment.section.faculty && (
                    <p>Instructor: {enrollment.section.faculty}</p>
                  )}
                  {enrollment.section.meetings && enrollment.section.meetings.length > 0 && (
                    <div className="mt-1">
                      {enrollment.section.meetings.map((meeting, idx) => (
                        <p key={idx}>
                          {meeting.dayOfWeek} {meeting.startTime} - {meeting.endTime}
                          {meeting.location && ` @ ${meeting.location}`}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {/* Visibility toggle */}
              <button
                onClick={() =>
                  onUpdate(enrollment.id, {
                    visibility: enrollment.visibility === 'PRIVATE' ? 'FRIENDS' : 'PRIVATE',
                  })
                }
                className={cn(
                  'p-2 rounded-lg transition-colors',
                  enrollment.visibility === 'FRIENDS'
                    ? 'bg-green-100 text-green-700 hover:bg-green-200'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                )}
                title={enrollment.visibility === 'FRIENDS' ? 'Visible to friends' : 'Private'}
              >
                {enrollment.visibility === 'FRIENDS' ? (
                  <Eye className="w-5 h-5" />
                ) : (
                  <EyeOff className="w-5 h-5" />
                )}
              </button>

              {/* Share times toggle */}
              {enrollment.visibility === 'FRIENDS' && (
                <button
                  onClick={() => onUpdate(enrollment.id, { shareTimes: !enrollment.shareTimes })}
                  className={cn(
                    'p-2 rounded-lg transition-colors',
                    enrollment.shareTimes
                      ? 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  )}
                  title={enrollment.shareTimes ? 'Times visible to friends' : 'Times hidden'}
                >
                  <Clock className="w-5 h-5" />
                </button>
              )}

              {/* Delete button */}
              <button
                onClick={() => onDelete(enrollment.id)}
                className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                title="Remove from schedule"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function GridView({ enrollments }: { enrollments: Enrollment[] }) {
  // Group meetings by day
  const meetingsByDay: Record<string, { enrollment: Enrollment; meeting: MeetingTime }[]> = {}

  for (const day of DAYS_OF_WEEK) {
    meetingsByDay[day] = []
  }

  for (const enrollment of enrollments) {
    if (enrollment.section?.meetings) {
      for (const meeting of enrollment.section.meetings) {
        if (meetingsByDay[meeting.dayOfWeek]) {
          meetingsByDay[meeting.dayOfWeek].push({ enrollment, meeting })
        }
      }
    }
  }

  // Time slots from 8 AM to 10 PM
  const hours = Array.from({ length: 14 }, (_, i) => i + 8)

  return (
    <div className="card overflow-auto">
      <div className="schedule-grid min-w-[800px]">
        {/* Header row */}
        <div className="p-2 font-medium text-gray-500 text-sm border-b">Time</div>
        {DAYS_OF_WEEK.map((day) => (
          <div key={day} className="p-2 font-medium text-gray-900 text-center border-b">
            {day}
          </div>
        ))}

        {/* Time slots */}
        {hours.map((hour) => (
          <>
            <div key={`time-${hour}`} className="p-2 text-sm text-gray-500 border-r">
              {hour > 12 ? `${hour - 12}:00 PM` : hour === 12 ? '12:00 PM' : `${hour}:00 AM`}
            </div>
            {DAYS_OF_WEEK.map((day) => (
              <div key={`${day}-${hour}`} className="time-slot border-r border-b min-h-[60px] relative">
                {meetingsByDay[day]
                  .filter((item) => {
                    const startHour = parseInt(item.meeting.startTime.split(':')[0])
                    const isPM = item.meeting.startTime.toLowerCase().includes('pm')
                    const adjustedHour = isPM && startHour !== 12 ? startHour + 12 : startHour
                    return adjustedHour === hour
                  })
                  .map((item, idx) => (
                    <div
                      key={idx}
                      className="class-block bg-cbs-blue text-white"
                      style={{ top: '2px' }}
                    >
                      <div className="font-medium truncate">{item.enrollment.course.code}</div>
                      <div className="text-xs opacity-80 truncate">
                        {item.meeting.startTime} - {item.meeting.endTime}
                      </div>
                    </div>
                  ))}
              </div>
            ))}
          </>
        ))}
      </div>
    </div>
  )
}

function AddClassModal({
  termId,
  onClose,
  onAdded,
}: {
  termId: string
  onClose: () => void
  onAdded: () => void
}) {
  const [step, setStep] = useState<'search' | 'manual'>('search')
  const [courseCode, setCourseCode] = useState('')
  const [searching, setSearching] = useState(false)
  const [searchResult, setSearchResult] = useState<{
    code: string
    title: string
    sections: {
      sectionCode: string
      faculty?: string
      meetings: MeetingTime[]
    }[]
  } | null>(null)
  const [error, setError] = useState('')
  const [selectedSection, setSelectedSection] = useState<string>('')

  // Manual entry fields
  const [manualTitle, setManualTitle] = useState('')
  const [manualSection, setManualSection] = useState('')
  const [manualFaculty, setManualFaculty] = useState('')

  const [visibility, setVisibility] = useState<'PRIVATE' | 'FRIENDS'>('PRIVATE')
  const [shareTimes, setShareTimes] = useState(false)
  const [adding, setAdding] = useState(false)

  const handleSearch = async () => {
    if (!courseCode.trim()) return

    setSearching(true)
    setError('')
    setSearchResult(null)

    try {
      const response = await fetch(
        `/api/courses/lookup?code=${encodeURIComponent(courseCode.trim())}`
      )
      const data = await response.json()

      if (response.ok && data.data) {
        setSearchResult(data.data)
        if (data.data.sections?.length > 0) {
          setSelectedSection(data.data.sections[0].sectionCode)
        }
      } else if (data.manualEntry) {
        setError('Course not found in catalogue. You can add it manually.')
        setStep('manual')
      } else {
        setError(data.error || 'Failed to lookup course')
      }
    } catch {
      setError('Failed to lookup course. Try manual entry.')
    } finally {
      setSearching(false)
    }
  }

  const handleAdd = async () => {
    setAdding(true)
    setError('')

    try {
      const body: Record<string, unknown> = {
        courseCode: searchResult?.code || courseCode.toUpperCase().trim(),
        courseTitle: searchResult?.title || manualTitle,
        visibility,
        shareTimes,
      }

      if (searchResult && selectedSection) {
        const section = searchResult.sections.find((s) => s.sectionCode === selectedSection)
        if (section) {
          body.sectionCode = section.sectionCode
          body.faculty = section.faculty
          body.meetings = section.meetings
        }
      } else if (manualSection) {
        body.sectionCode = manualSection
        body.faculty = manualFaculty
      }

      const response = await fetch('/api/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const data = await response.json()

      if (response.ok) {
        onAdded()
      } else {
        setError(data.error || 'Failed to add class')
      }
    } catch {
      setError('Failed to add class')
    } finally {
      setAdding(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-auto">
        <div className="p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Add Class</h2>

          {error && (
            <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4 text-sm">{error}</div>
          )}

          {step === 'search' && !searchResult ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Course Code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value.toUpperCase())}
                    placeholder="e.g., B8154"
                    className="input-field flex-1"
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  />
                  <button
                    onClick={handleSearch}
                    disabled={searching || !courseCode.trim()}
                    className="btn-primary flex items-center gap-2"
                  >
                    <Search className="w-4 h-4" />
                    {searching ? 'Searching...' : 'Search'}
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Search the CBS course catalogue by code
                </p>
              </div>

              <div className="text-center text-gray-500 text-sm">or</div>

              <button
                onClick={() => setStep('manual')}
                className="btn-secondary w-full"
              >
                Add Manually
              </button>
            </div>
          ) : searchResult ? (
            <div className="space-y-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900">{searchResult.code}</h3>
                <p className="text-gray-700">{searchResult.title}</p>
              </div>

              {searchResult.sections.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Select Section
                  </label>
                  <select
                    value={selectedSection}
                    onChange={(e) => setSelectedSection(e.target.value)}
                    className="input-field"
                  >
                    {searchResult.sections.map((section) => (
                      <option key={section.sectionCode} value={section.sectionCode}>
                        {section.sectionCode}
                        {section.faculty && ` - ${section.faculty}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <VisibilityOptions
                visibility={visibility}
                shareTimes={shareTimes}
                onVisibilityChange={setVisibility}
                onShareTimesChange={setShareTimes}
              />

              <div className="flex gap-2">
                <button onClick={() => setSearchResult(null)} className="btn-secondary flex-1">
                  Back
                </button>
                <button onClick={handleAdd} disabled={adding} className="btn-primary flex-1">
                  {adding ? 'Adding...' : 'Add to Schedule'}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Course Code *
                </label>
                <input
                  type="text"
                  value={courseCode}
                  onChange={(e) => setCourseCode(e.target.value.toUpperCase())}
                  placeholder="e.g., B8154"
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Course Title *
                </label>
                <input
                  type="text"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="e.g., Advanced Corporate Finance"
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Section (optional)
                </label>
                <input
                  type="text"
                  value={manualSection}
                  onChange={(e) => setManualSection(e.target.value)}
                  placeholder="e.g., B8154-001"
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Instructor (optional)
                </label>
                <input
                  type="text"
                  value={manualFaculty}
                  onChange={(e) => setManualFaculty(e.target.value)}
                  placeholder="e.g., Prof. Smith"
                  className="input-field"
                />
              </div>

              <VisibilityOptions
                visibility={visibility}
                shareTimes={shareTimes}
                onVisibilityChange={setVisibility}
                onShareTimesChange={setShareTimes}
              />

              <div className="flex gap-2">
                <button onClick={() => setStep('search')} className="btn-secondary flex-1">
                  Back to Search
                </button>
                <button
                  onClick={handleAdd}
                  disabled={adding || !courseCode.trim() || !manualTitle.trim()}
                  className="btn-primary flex-1"
                >
                  {adding ? 'Adding...' : 'Add to Schedule'}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="border-t p-4 bg-gray-50 rounded-b-lg">
          <button onClick={onClose} className="btn-secondary w-full">
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

function VisibilityOptions({
  visibility,
  shareTimes,
  onVisibilityChange,
  onShareTimesChange,
}: {
  visibility: 'PRIVATE' | 'FRIENDS'
  shareTimes: boolean
  onVisibilityChange: (v: 'PRIVATE' | 'FRIENDS') => void
  onShareTimesChange: (v: boolean) => void
}) {
  return (
    <div className="space-y-3 p-4 bg-gray-50 rounded-lg">
      <h4 className="font-medium text-gray-900 text-sm">Privacy Settings</h4>

      <label className="flex items-center gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={visibility === 'FRIENDS'}
          onChange={(e) => onVisibilityChange(e.target.checked ? 'FRIENDS' : 'PRIVATE')}
          className="w-4 h-4 rounded border-gray-300 text-cbs-blue focus:ring-cbs-blue"
        />
        <span className="text-sm text-gray-700">Share with friends</span>
      </label>

      {visibility === 'FRIENDS' && (
        <label className="flex items-center gap-3 cursor-pointer ml-7">
          <input
            type="checkbox"
            checked={shareTimes}
            onChange={(e) => onShareTimesChange(e.target.checked)}
            className="w-4 h-4 rounded border-gray-300 text-cbs-blue focus:ring-cbs-blue"
          />
          <span className="text-sm text-gray-700">Also share meeting times</span>
        </label>
      )}

      <p className="text-xs text-gray-500">
        {visibility === 'PRIVATE'
          ? 'This class will only be visible to you'
          : shareTimes
          ? 'Friends can see the class name, section, and meeting times'
          : 'Friends can see the class name only'}
      </p>
    </div>
  )
}
