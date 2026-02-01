export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-cbs-blue to-cbs-lightblue p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">CBS Classmates</h1>
          <p className="text-white/80">See which classes your friends are taking</p>
        </div>
        {children}
      </div>
    </div>
  )
}
