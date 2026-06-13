import RegisterForm from '@/components/auth/RegisterForm'

export const metadata = { title: 'Criar conta — Arcvex' }

export default function RegisterPage() {
  return (
    <div>
      <h1 className="text-xl font-bold text-white mb-1 text-center">Criar conta</h1>
      <p className="text-zinc-500 text-sm text-center mb-6">Comece a usar o Arcvex</p>
      <RegisterForm />
    </div>
  )
}
