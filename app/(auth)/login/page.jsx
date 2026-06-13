import LoginForm from '@/components/auth/LoginForm'

export const metadata = { title: 'Entrar — Arcvex' }

export default function LoginPage() {
  return (
    <div>
      <h1 className="text-xl font-bold text-white mb-1 text-center">Entrar</h1>
      <p className="text-zinc-500 text-sm text-center mb-6">Acesse sua conta Arcvex</p>
      <LoginForm />
    </div>
  )
}
