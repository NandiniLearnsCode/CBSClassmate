'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { validateCBSEmail } from '@/lib/utils'
import { ALLOWED_EMAIL_DOMAIN } from '@/lib/constants'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    const error = searchParams.get('error')
    if (error === 'unauthorized_domain') {
      setMessage({
        type: 'error',
        text: `Only @${ALLOWED_EMAIL_DOMAIN} email addresses are allowed. This app is exclusively for CBS students.`
      })
    } else if (error === 'auth_failed') {
      setMessage({ type: 'error', text: 'Authentication failed. Please try again.' })
    }
  }, [searchParams])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage(null)

    // Validate email domain
    const validation = validateCBSEmail(email)
    if (!validation.valid) {
      setMessage({ type: 'error', text: validation.error! })
      return
    }

    setLoading(true)

    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signInWithOtp({
        email: email.toLowerCase().trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      })

      if (error) {
        setMessage({ type: 'error', text: error.message })
      } else {
        setMessage({
          type: 'success',
          text: 'Check your email for the magic link to sign in!'
        })
      }
    } catch {
      setMessage({ type: 'error', text: 'An unexpected error occurred. Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card">
      <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">Welcome Back</h2>

      {message && (
        <div
          className={`p-4 rounded-lg mb-6 ${
            message.type === 'error'
              ? 'bg-red-50 text-red-700 border border-red-200'
              : 'bg-green-50 text-green-700 border border-green-200'
          }`}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
            CBS Email Address
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={`your.name@${ALLOWED_EMAIL_DOMAIN}`}
            className="input-field"
            required
          />
          <p className="text-xs text-gray-500 mt-1">
            Only @{ALLOWED_EMAIL_DOMAIN} emails are allowed
          </p>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full"
        >
          {loading ? 'Sending Magic Link...' : 'Send Magic Link'}
        </button>
      </form>

      <div className="mt-6 text-center text-sm text-gray-600">
        Don&apos;t have an account?{' '}
        <Link href="/signup" className="text-cbs-blue hover:underline font-medium">
          Sign up
        </Link>
      </div>
    </div>
  )
}
