'use client'

import { useState, useEffect, useCallback } from 'react'
import { Settings, Lock, Eye, EyeOff, Save, User } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { MeetingTime } from '@/lib/types'

interface UserSettings {
  id: string
  email: string
  name: string | null
  defaultVisibility: 'PRIVATE' | 'FRIENDS'
}

interface Enrollment {
  id: string
  visibility: 'PRIVATE' | 'FRIENDS'
  shareTimes: boolean
  course: {
    code: string
    title: string
  }
  section: {
    meetings: MeetingTime[] | null
  } | null
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<UserSettings | null>(null)
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  )

  // Form state
  const [name, setName] = useState('')
  const [defaultVisibility, setDefaultVisibility] = useState<'PRIVATE' | 'FRIENDS'>('PRIVATE')

  const fetchSettings = useCallback(async () => {
    try {
      const [settingsRes, scheduleRes] = await Promise.all([
        fetch('/api/user/settings'),
        fetch('/api/schedule'),
      ])

      const settingsData = await settingsRes.json()
      const scheduleData = await scheduleRes.json()

      if (settingsData.user) {
        setSettings(settingsData.user)
        setName(settingsData.user.name || '')
        setDefaultVisibility(settingsData.user.defaultVisibility)
      }

      if (scheduleData.enrollments) {
        setEnrollments(scheduleData.enrollments)
      }
    } catch (error) {
      console.error('Error fetching settings:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])

  const handleSaveSettings = async () => {
    setSaving(true)
    setMessage(null)

    try {
      const response = await fetch('/api/user/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, defaultVisibility }),
      })

      if (response.ok) {
        setMessage({ type: 'success', text: 'Settings saved successfully' })
        fetchSettings()
      } else {
        const data = await response.json()
        setMessage({ type: 'error', text: data.error || 'Failed to save settings' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Failed to save settings' })
    } finally {
      setSaving(false)
    }
  }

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
        fetchSettings()
      }
    } catch (error) {
      console.error('Error updating enrollment:', error)
    }
  }

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cbs-blue mx-auto"></div>
        <p className="text-gray-600 mt-2">Loading settings...</p>
      </div>
    )
  }

  return (
    <div className="max-w-3xl">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600 mt-1">Manage your profile and privacy preferences</p>
      </div>

      {message && (
        <div
          className={cn(
            'p-4 rounded-lg mb-6',
            message.type === 'error'
              ? 'bg-red-50 text-red-700 border border-red-200'
              : 'bg-green-50 text-green-700 border border-green-200'
          )}
        >
          {message.text}
        </div>
      )}

      {/* Profile Section */}
      <section className="card mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <User className="w-5 h-5" />
          Profile
        </h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              value={settings?.email || ''}
              disabled
              className="input-field bg-gray-50 text-gray-500"
            />
            <p className="text-xs text-gray-500 mt-1">
              Email cannot be changed
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Display Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="input-field"
            />
          </div>
        </div>
      </section>

      {/* Privacy Section */}
      <section className="card mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Lock className="w-5 h-5" />
          Default Privacy Settings
        </h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Default visibility for new classes
            </label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="visibility"
                  checked={defaultVisibility === 'PRIVATE'}
                  onChange={() => setDefaultVisibility('PRIVATE')}
                  className="w-4 h-4 text-cbs-blue"
                />
                <span className="text-sm">Private (only visible to you)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="visibility"
                  checked={defaultVisibility === 'FRIENDS'}
                  onChange={() => setDefaultVisibility('FRIENDS')}
                  className="w-4 h-4 text-cbs-blue"
                />
                <span className="text-sm">Friends (visible to accepted friends)</span>
              </label>
            </div>
          </div>

          <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
            Your schedule is private by default. Only accepted friends can see classes
            you choose to share.
          </p>
        </div>

        <button
          onClick={handleSaveSettings}
          disabled={saving}
          className="btn-primary mt-4 flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </section>

      {/* Per-Class Privacy */}
      <section className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Settings className="w-5 h-5" />
          Class Privacy Settings
        </h2>

        {enrollments.length === 0 ? (
          <p className="text-gray-600 text-sm">
            No classes in your schedule yet. Add classes to manage their privacy.
          </p>
        ) : (
          <div className="space-y-3">
            {enrollments.map((enrollment) => (
              <div
                key={enrollment.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900">{enrollment.course.code}</p>
                  <p className="text-sm text-gray-600 truncate">
                    {enrollment.course.title}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {/* Visibility toggle */}
                  <button
                    onClick={() =>
                      handleUpdateEnrollment(enrollment.id, {
                        visibility:
                          enrollment.visibility === 'PRIVATE' ? 'FRIENDS' : 'PRIVATE',
                      })
                    }
                    className={cn(
                      'p-2 rounded-lg transition-colors flex items-center gap-1 text-sm',
                      enrollment.visibility === 'FRIENDS'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-200 text-gray-600'
                    )}
                    title={
                      enrollment.visibility === 'FRIENDS'
                        ? 'Visible to friends'
                        : 'Private'
                    }
                  >
                    {enrollment.visibility === 'FRIENDS' ? (
                      <>
                        <Eye className="w-4 h-4" />
                        <span className="hidden sm:inline">Shared</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-4 h-4" />
                        <span className="hidden sm:inline">Private</span>
                      </>
                    )}
                  </button>

                  {/* Share times toggle (only if shared) */}
                  {enrollment.visibility === 'FRIENDS' && (
                    <button
                      onClick={() =>
                        handleUpdateEnrollment(enrollment.id, {
                          shareTimes: !enrollment.shareTimes,
                        })
                      }
                      className={cn(
                        'px-3 py-2 rounded-lg transition-colors text-sm',
                        enrollment.shareTimes
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-gray-200 text-gray-600'
                      )}
                    >
                      {enrollment.shareTimes ? 'Times shared' : 'Times hidden'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
