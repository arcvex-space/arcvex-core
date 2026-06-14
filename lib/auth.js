import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import { authConfig } from '@/lib/auth.config'
import { connectDB } from '@/lib/db'
import { verifyPassword } from '@/lib/crypto'
import { loginSchema } from '@/lib/validations'
import { checkRateLimit, getLoginLimiter } from '@/lib/ratelimit'

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,

  providers: [
    Credentials({
      async authorize(credentials, req) {
        const ip =
          req?.headers?.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'

        try {
          await checkRateLimit(getLoginLimiter, `login:${ip}`)
        } catch {
          throw new Error('RATE_LIMITED')
        }

        const parsed = loginSchema.safeParse(credentials)
        if (!parsed.success) return null

        await connectDB()
        const { default: User } = await import('@/models/User')
        await import('@/models/Role')

        const user = await User.findOne({ email: parsed.data.email })
          .populate('roles', 'name permissions')
          .lean()

        if (!user || !user.isActive) return null

        const valid = await verifyPassword(parsed.data.password, user.passwordHash)
        if (!valid) return null

        await User.findByIdAndUpdate(user._id, { lastLoginAt: new Date() })

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          roles: user.roles,
        }
      },
    }),
  ],
})
