'use client'

import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function InvitePage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [status, setStatus] = useState<'loading' | 'valid' | 'invalid' | 'expired'>('loading')
  const [inviterEmail, setInviterEmail] = useState<string>('')

  const token = searchParams.get('token')

  useEffect(() => {
    async function validateToken() {
      if (!token) {
        setStatus('invalid')
        return
      }

      try {
        const response = await fetch(`/api/invite/validate?token=${token}`)
        const data = await response.json()

        if (data.valid) {
          setStatus('valid')
          setInviterEmail(data.inviterEmail)

          // Check if user is already logged in
          const supabase = createClient()
          const { data: { session } } = await supabase.auth.getSession()

          if (session) {
            // User is logged in, redirect to accept the invite
            router.push(`/api/invite/accept?token=${token}`)
          }
        } else if (data.expired) {
          setStatus('expired')
        } else {
          setStatus('invalid')
        }
      } catch {
        setStatus('invalid')
      }
    }

    validateToken()
  }, [token, router])

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cbs-blue mx-auto mb-4"></div>
          <p className="text-gray-600">Validating invite...</p>
        </div>
      </div>
    )
  }

  if (status === 'invalid') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="card max-w-md w-full text-center">
          <div className="text-red-500 text-5xl mb-4">!</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Invalid Invite</h1>
          <p className="text-gray-600 mb-6">
            This invite link is invalid. Please ask your friend to send you a new invite.
          </p>
          <Link href="/login" className="btn-primary inline-block">
            Go to Login
          </Link>
        </div>
      </div>
    )
  }

  if (status === 'expired') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="card max-w-md w-full text-center">
          <div className="text-yellow-500 text-5xl mb-4">!</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Invite Expired</h1>
          <p className="text-gray-600 mb-6">
            This invite link has expired. Please ask your friend to send you a new invite.
          </p>
          <Link href="/login" className="btn-primary inline-block">
            Go to Login
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-cbs-blue to-cbs-lightblue p-4">
      <div className="card max-w-md w-full text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">CBS Classmates</h1>
        <p className="text-gray-600 mb-6">
          You&apos;ve been invited to connect by<br />
          <span className="font-medium text-cbs-blue">{inviterEmail}</span>
        </p>

        <div className="space-y-4">
          <Link
            href={`/signup?invite=${token}`}
            className="btn-primary w-full block text-center"
          >
            Create Account & Connect
          </Link>

          <Link
            href={`/login?invite=${token}`}
            className="btn-secondary w-full block text-center"
          >
            Already have an account? Log in
          </Link>
        </div>

        <p className="text-xs text-gray-500 mt-6">
          CBS Classmates helps you see which classes your friends are taking.
          Only @gsb.columbia.edu emails are allowed.
        </p>
      </div>
    </div>
  )
}
