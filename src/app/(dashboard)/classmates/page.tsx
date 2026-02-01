'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { BookOpen, Users, ChevronDown } from 'lucide-react'
import Link from 'next/link'

interface Enrollment {
  id: string
  course: {
    id: string
    code: string
    title: string
  }
  term: {
    id: string
    name: string
  }
}

interface Classmate {
  id: string
  name: string | null
  email: string
  sectionCode?: string
}

export default function ClassmatesPage() {
  const searchParams = useSearchParams()
  const courseFromUrl = searchParams.get('course')

  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [selectedCourse, setSelectedCourse] = useState<string>(courseFromUrl || '')
  const [classmates, setClassmates] = useState<Classmate[]>([])
  const [courseInfo, setCourseInfo] = useState<{ code: string; title: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingClassmates, setLoadingClassmates] = useState(false)

  const fetchEnrollments = useCallback(async () => {
    try {
      const response = await fetch('/api/schedule')
      const data = await response.json()
      if (data.enrollments) {
        setEnrollments(data.enrollments)
        // If we have a course from URL and it matches, select it
        if (courseFromUrl) {
          const match = data.enrollments.find(
            (e: Enrollment) => e.course.code === courseFromUrl
          )
          if (match) {
            setSelectedCourse(match.course.code)
          }
        }
      }
    } catch (error) {
      console.error('Error fetching enrollments:', error)
    } finally {
      setLoading(false)
    }
  }, [courseFromUrl])

  const fetchClassmates = useCallback(async (courseCode: string) => {
    if (!courseCode) return

    setLoadingClassmates(true)
    try {
      const response = await fetch(`/api/courses/${courseCode}/friends`)
      const data = await response.json()

      if (response.ok) {
        setClassmates(data.classmates)
        setCourseInfo(data.course)
      } else {
        setClassmates([])
        setCourseInfo(null)
      }
    } catch (error) {
      console.error('Error fetching classmates:', error)
      setClassmates([])
    } finally {
      setLoadingClassmates(false)
    }
  }, [])

  useEffect(() => {
    fetchEnrollments()
  }, [fetchEnrollments])

  useEffect(() => {
    if (selectedCourse) {
      fetchClassmates(selectedCourse)
    } else {
      setClassmates([])
      setCourseInfo(null)
    }
  }, [selectedCourse, fetchClassmates])

  // Get unique courses
  const uniqueCourses = enrollments.reduce(
    (acc, e) => {
      if (!acc.find((c) => c.code === e.course.code)) {
        acc.push(e.course)
      }
      return acc
    },
    [] as { id: string; code: string; title: string }[]
  )

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Classmates</h1>
        <p className="text-gray-600 mt-1">
          See which friends are taking the same classes as you
        </p>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cbs-blue mx-auto"></div>
          <p className="text-gray-600 mt-2">Loading your classes...</p>
        </div>
      ) : uniqueCourses.length === 0 ? (
        <div className="card text-center py-12">
          <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No classes yet</h3>
          <p className="text-gray-600 mb-4">
            Add classes to your schedule to see classmates
          </p>
          <Link href="/schedule" className="btn-primary inline-block">
            Go to My Schedule
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Course Selector */}
          <div className="lg:col-span-1">
            <div className="card sticky top-4">
              <h2 className="font-semibold text-gray-900 mb-4">Your Classes</h2>
              <div className="space-y-2">
                {uniqueCourses.map((course) => (
                  <button
                    key={course.code}
                    onClick={() => setSelectedCourse(course.code)}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
                      selectedCourse === course.code
                        ? 'bg-cbs-blue text-white'
                        : 'hover:bg-gray-100'
                    }`}
                  >
                    <p className="font-medium">{course.code}</p>
                    <p
                      className={`text-sm ${
                        selectedCourse === course.code
                          ? 'text-white/80'
                          : 'text-gray-600'
                      } truncate`}
                    >
                      {course.title}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Classmates List */}
          <div className="lg:col-span-2">
            {!selectedCourse ? (
              <div className="card text-center py-12">
                <ChevronDown className="w-8 h-8 text-gray-400 mx-auto mb-2 lg:hidden" />
                <p className="text-gray-600">Select a class to see classmates</p>
              </div>
            ) : loadingClassmates ? (
              <div className="card text-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cbs-blue mx-auto"></div>
                <p className="text-gray-600 mt-2">Loading classmates...</p>
              </div>
            ) : (
              <div>
                {courseInfo && (
                  <div className="mb-4">
                    <h2 className="text-xl font-bold text-gray-900">
                      {courseInfo.code}
                    </h2>
                    <p className="text-gray-600">{courseInfo.title}</p>
                  </div>
                )}

                {classmates.length === 0 ? (
                  <div className="card text-center py-12">
                    <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      No friends in this class
                    </h3>
                    <p className="text-gray-600">
                      None of your friends have shared that they&apos;re taking this class
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-sm text-gray-600">
                      {classmates.length} friend{classmates.length !== 1 ? 's' : ''}{' '}
                      taking this class
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {classmates.map((classmate) => (
                        <Link
                          key={classmate.id}
                          href={`/friends/${classmate.id}`}
                          className="card hover:border-cbs-blue transition-colors group"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-cbs-blue text-white flex items-center justify-center text-sm font-medium">
                              {classmate.name?.[0]?.toUpperCase() ||
                                classmate.email[0].toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              {classmate.name && (
                                <p className="font-medium text-gray-900 group-hover:text-cbs-blue transition-colors truncate">
                                  {classmate.name}
                                </p>
                              )}
                              <p className="text-sm text-gray-600 truncate">
                                {classmate.email}
                              </p>
                              {classmate.sectionCode && (
                                <p className="text-xs text-gray-500">
                                  Section: {classmate.sectionCode}
                                </p>
                              )}
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
