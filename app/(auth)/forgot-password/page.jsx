import ForgotPasswordForm from '@/components/auth/ForgotPasswordForm'

export const metadata = { title: 'Esqueceu a senha — Arcvex' }

export default function ForgotPasswordPage() {
  return (
    <div>
      <h1 className="text-xl font-bold text-white mb-1 text-center">Recuperar senha</h1>
      <p className="text-zinc-500 text-sm text-center mb-6">
        Enviaremos um link para redefinir sua senha
      </p>
      <ForgotPasswordForm />
    </div>
  )
}
