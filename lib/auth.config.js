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
    jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.avatar = user.avatar
        token.roles = user.roles
      }
      return token
    },
    session({ session, token }) {
      session.user.id = token.id
      session.user.avatar = token.avatar
      session.user.roles = token.roles
      return session
    },
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user
      const { pathname } = nextUrl

      const isProtected =
        pathname.startsWith('/dashboard') ||
        pathname.startsWith('/settings') ||
        pathname.startsWith('/marketplace')

      if (isProtected && !isLoggedIn) return false

      // Redireciona raiz para /dashboard
      if (pathname === '/' && isLoggedIn) {
        return Response.redirect(new URL('/dashboard', nextUrl))
      }

      return true
    },
  },
}
