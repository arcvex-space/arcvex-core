/** Base NextAuth config — sem dependências nativas (argon2, mongoose).
 *  Importado pelo middleware (Edge Runtime) e por lib/auth.js (Node.js). */
export const authConfig = {
  session: { strategy: 'jwt', maxAge: 60 * 15 },

  pages: {
    signIn: '/login',
    error: '/login',
  },

  providers: [],

  callbacks: {
    jwt({ token, user, trigger, session: updatedSession }) {
      if (user) {
        token.id    = user.id
        token.avatar = user.avatar
        token.roles  = user.roles
        token.grantedPermissions = user.grantedPermissions ?? []
      }
      if (trigger === 'update' && updatedSession?.grantedPermissions) {
        token.grantedPermissions = updatedSession.grantedPermissions
      }
      return token
    },
    session({ session, token }) {
      session.user.id                 = token.id
      session.user.avatar             = token.avatar
      session.user.roles              = token.roles
      session.user.grantedPermissions = token.grantedPermissions ?? []
      return session
    },
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user
      const { pathname } = nextUrl

      const isPublic =
        pathname.startsWith('/login') ||
        pathname.startsWith('/register') ||
        pathname.startsWith('/forgot-password') ||
        pathname.startsWith('/reset-password') ||
        pathname.startsWith('/invite')

      if (!isPublic && !isLoggedIn) return false

      // Redireciona raiz para /dashboard
      if (pathname === '/' && isLoggedIn) {
        return Response.redirect(new URL('/dashboard', nextUrl))
      }

      return true
    },
  },
}
