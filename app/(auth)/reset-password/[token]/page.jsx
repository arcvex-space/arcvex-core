import ResetPasswordForm from '@/components/auth/ResetPasswordForm'

export const metadata = { title: 'Redefinir senha — Arcvex' }

export default function ResetPasswordPage({ params }) {
  return (
    <div>
      <h1 className="text-xl font-bold text-white mb-1 text-center">Nova senha</h1>
      <p className="text-zinc-500 text-sm text-center mb-6">Digite sua nova senha</p>
      <ResetPasswordForm token={params.token} />
    </div>
  )
}
