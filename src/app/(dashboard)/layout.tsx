import { redirect } from 'next/navigation'
import { getServerUser } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { Sidebar } from '@/components/Sidebar'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabaseUser = await getServerUser()

  if (!supabaseUser?.email) {
    redirect('/login')
  }

  // Get or create user in our database
  let user = await prisma.user.findUnique({
    where: { email: supabaseUser.email.toLowerCase() },
  })

  if (!user) {
    user = await prisma.user.create({
      data: {
        email: supabaseUser.email.toLowerCase(),
        name: supabaseUser.user_metadata?.full_name || null,
      },
    })
  }

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar userEmail={user.email} userName={user.name} />
      <main className="flex-1 overflow-auto">
        <div className="p-8">{children}</div>
      </main>
    </div>
  )
}
