import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { connectDB } from '@/lib/db'

export async function requireModuleAccess(moduleId) {
  const session = await auth()
  if (!session) redirect('/login')
  await connectDB()
  const { default: UserModule } = await import('@/models/UserModule')
  const has = await UserModule.exists({ userId: session.user.id, moduleId })
  if (!has) redirect('/marketplace')
}
