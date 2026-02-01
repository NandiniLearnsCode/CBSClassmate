'use client'

import { useState, useEffect, useCallback } from 'react'
import { UserPlus, Check, X, Copy, ExternalLink, Users, Mail, Clock } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ALLOWED_EMAIL_DOMAIN } from '@/lib/constants'
import Link from 'next/link'

interface Friend {
  id: string
  friendId: string
  email: string
  name: string | null
  status: string
  createdAt: string
}

interface PendingRequest {
  id: string
  type: 'incoming' | 'outgoing'
  email: string
  name: string | null
  createdAt: string
}

export default function FriendsPage() {
  const [friends, setFriends] = useState<Friend[]>([])
  const [incomingRequests, setIncomingRequests] = useState<PendingRequest[]>([])
  const [outgoingRequests, setOutgoingRequests] = useState<PendingRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [showInviteModal, setShowInviteModal] = useState(false)

  const fetchFriends = useCallback(async () => {
    try {
      const response = await fetch('/api/friends')
      const data = await response.json()
      if (data.friends) {
        setFriends(data.friends)
      }
      if (data.incomingRequests) {
        setIncomingRequests(data.incomingRequests)
      }
      if (data.outgoingRequests) {
        setOutgoingRequests(data.outgoingRequests)
      }
    } catch (error) {
      console.error('Error fetching friends:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchFriends()
  }, [fetchFriends])

  const handleRespond = async (friendshipId: string, action: 'accept' | 'decline') => {
    try {
      const response = await fetch('/api/friends/respond', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ friendshipId, action }),
      })

      if (response.ok) {
        fetchFriends()
      }
    } catch (error) {
      console.error('Error responding to request:', error)
    }
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Friends</h1>
          <p className="text-gray-600 mt-1">
            Connect with classmates to see shared classes
          </p>
        </div>

        <button
          onClick={() => setShowInviteModal(true)}
          className="btn-primary flex items-center gap-2"
        >
          <UserPlus className="w-5 h-5" />
          Invite Friend
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cbs-blue mx-auto"></div>
          <p className="text-gray-600 mt-2">Loading friends...</p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Incoming Requests */}
          {incomingRequests.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <Mail className="w-5 h-5 text-cbs-blue" />
                Incoming Requests ({incomingRequests.length})
              </h2>
              <div className="space-y-3">
                {incomingRequests.map((request) => (
                  <div key={request.id} className="card flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-cbs-blue text-white flex items-center justify-center text-sm font-medium">
                        {request.name?.[0]?.toUpperCase() || request.email[0].toUpperCase()}
                      </div>
                      <div>
                        {request.name && (
                          <p className="font-medium text-gray-900">{request.name}</p>
                        )}
                        <p className="text-sm text-gray-600">{request.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleRespond(request.id, 'accept')}
                        className="p-2 rounded-lg bg-green-100 text-green-700 hover:bg-green-200 transition-colors"
                        title="Accept"
                      >
                        <Check className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleRespond(request.id, 'decline')}
                        className="p-2 rounded-lg bg-red-100 text-red-700 hover:bg-red-200 transition-colors"
                        title="Decline"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Outgoing Requests */}
          {outgoingRequests.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <Clock className="w-5 h-5 text-gray-500" />
                Pending Invites ({outgoingRequests.length})
              </h2>
              <div className="space-y-3">
                {outgoingRequests.map((request) => (
                  <div key={request.id} className="card flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center text-sm font-medium">
                        {request.name?.[0]?.toUpperCase() || request.email[0].toUpperCase()}
                      </div>
                      <div>
                        {request.name && (
                          <p className="font-medium text-gray-900">{request.name}</p>
                        )}
                        <p className="text-sm text-gray-600">{request.email}</p>
                      </div>
                    </div>

                    <span className="text-sm text-gray-500">Pending</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Friends List */}
          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Users className="w-5 h-5 text-cbs-blue" />
              Friends ({friends.length})
            </h2>

            {friends.length === 0 ? (
              <div className="card text-center py-12">
                <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No friends yet</h3>
                <p className="text-gray-600 mb-4">
                  Invite your CBS classmates to see shared classes
                </p>
                <button
                  onClick={() => setShowInviteModal(true)}
                  className="btn-primary inline-flex items-center gap-2"
                >
                  <UserPlus className="w-5 h-5" />
                  Invite a Friend
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {friends.map((friend) => (
                  <Link
                    key={friend.id}
                    href={`/friends/${friend.friendId}`}
                    className="card hover:border-cbs-blue transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-cbs-blue text-white flex items-center justify-center text-lg font-medium">
                        {friend.name?.[0]?.toUpperCase() || friend.email[0].toUpperCase()}
                      </div>
                      <div className="flex-1">
                        {friend.name && (
                          <p className="font-medium text-gray-900 group-hover:text-cbs-blue transition-colors">
                            {friend.name}
                          </p>
                        )}
                        <p className="text-sm text-gray-600">{friend.email}</p>
                      </div>
                      <ExternalLink className="w-5 h-5 text-gray-400 group-hover:text-cbs-blue transition-colors" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Invite Modal */}
      {showInviteModal && (
        <InviteModal
          onClose={() => setShowInviteModal(false)}
          onInvited={() => {
            setShowInviteModal(false)
            fetchFriends()
          }}
        />
      )}
    </div>
  )
}

function InviteModal({
  onClose,
  onInvited,
}: {
  onClose: () => void
  onInvited: () => void
}) {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState<{ message: string; inviteLink?: string } | null>(null)
  const [copied, setCopied] = useState(false)

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess(null)

    try {
      const response = await fetch('/api/friends/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess({
          message: data.message,
          inviteLink: data.inviteLink,
        })
        if (!data.inviteLink) {
          // User already exists, just show success
          setTimeout(() => {
            onInvited()
          }, 2000)
        }
      } else {
        setError(data.error || 'Failed to send invite')
      }
    } catch {
      setError('Failed to send invite')
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = async () => {
    if (success?.inviteLink) {
      await navigator.clipboard.writeText(success.inviteLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Invite a Friend</h2>

          {error && (
            <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4 text-sm">{error}</div>
          )}

          {success ? (
            <div className="space-y-4">
              <div className="bg-green-50 text-green-700 p-3 rounded-lg text-sm">
                {success.message}
              </div>

              {success.inviteLink && (
                <div>
                  <p className="text-sm text-gray-600 mb-2">
                    This person doesn&apos;t have an account yet. Share this invite link with them:
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={success.inviteLink}
                      readOnly
                      className="input-field flex-1 text-sm"
                    />
                    <button
                      onClick={handleCopy}
                      className={cn(
                        'btn-secondary flex items-center gap-2',
                        copied && 'bg-green-100 text-green-700'
                      )}
                    >
                      <Copy className="w-4 h-4" />
                      {copied ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                </div>
              )}

              <button onClick={onInvited} className="btn-primary w-full">
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleInvite} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Friend&apos;s CBS Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={`friend@${ALLOWED_EMAIL_DOMAIN}`}
                  className="input-field"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Only @{ALLOWED_EMAIL_DOMAIN} emails are allowed
                </p>
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? 'Sending...' : 'Send Invite'}
              </button>
            </form>
          )}
        </div>

        <div className="border-t p-4 bg-gray-50 rounded-b-lg">
          <button onClick={onClose} className="btn-secondary w-full">
            {success ? 'Close' : 'Cancel'}
          </button>
        </div>
      </div>
    </div>
  )
}
