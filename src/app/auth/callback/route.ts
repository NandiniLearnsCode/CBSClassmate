import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { ALLOWED_EMAIL_DOMAIN } from '@/lib/constants'
import type { CookieToSet } from '@/lib/types'

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const inviteToken = requestUrl.searchParams.get('invite')

  if (code) {
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet: CookieToSet[]) {
            try {
              cookiesToSet.forEach(({ name, value, options }) => {
                cookieStore.set(name, value, options as Parameters<typeof cookieStore.set>[2])
              })
            } catch {
              // Ignore errors
            }
          },
        },
      }
    )

    const { data: { session }, error } = await supabase.auth.exchangeCodeForSession(code)

    if (error) {
      console.error('Auth callback error:', error)
      return NextResponse.redirect(
        new URL('/login?error=auth_failed', requestUrl.origin)
      )
    }

    if (session?.user?.email) {
      const email = session.user.email.toLowerCase()

      // Domain enforcement
      if (!email.endsWith(`@${ALLOWED_EMAIL_DOMAIN}`)) {
        await supabase.auth.signOut()
        return NextResponse.redirect(
          new URL('/login?error=unauthorized_domain', requestUrl.origin)
        )
      }

      // Create or update user in database
      try {
        await prisma.user.upsert({
          where: { email },
          update: {
            name: session.user.user_metadata?.full_name || null,
          },
          create: {
            email,
            name: session.user.user_metadata?.full_name || null,
          },
        })

        // If there's an invite token, process it
        if (inviteToken) {
          const invite = await prisma.inviteToken.findUnique({
            where: { token: inviteToken },
          })

          if (invite && !invite.used && invite.inviteeEmail.toLowerCase() === email) {
            // Mark token as used
            await prisma.inviteToken.update({
              where: { id: invite.id },
              data: { used: true },
            })

            // Auto-accept the friendship if there's a pending request
            const existingFriendship = await prisma.friendship.findFirst({
              where: {
                OR: [
                  { requester: { email: invite.inviterEmail }, receiver: { email } },
                  { requester: { email }, receiver: { email: invite.inviterEmail } },
                ],
              },
            })

            if (existingFriendship && existingFriendship.status === 'PENDING') {
              await prisma.friendship.update({
                where: { id: existingFriendship.id },
                data: { status: 'ACCEPTED' },
              })
            }
          }
        }
      } catch (dbError) {
        console.error('Database error in auth callback:', dbError)
        // Continue anyway - user is authenticated
      }
    }
  }

  // Redirect to the schedule page after successful auth
  return NextResponse.redirect(new URL('/schedule', requestUrl.origin))
}
