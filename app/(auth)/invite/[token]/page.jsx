import AcceptInviteForm from '@/components/auth/AcceptInviteForm'

export const metadata = { title: 'Aceitar convite — Arcvex' }

export default async function InvitePage({ params }) {
  const { token } = await params

  return (
    <div>
      <h1 className="text-xl font-bold text-white mb-1 text-center">Bem-vindo ao Arcvex</h1>
      <p className="text-zinc-500 text-sm text-center mb-6">Crie sua senha para ativar sua conta</p>
      <AcceptInviteForm token={token} />
    </div>
  )
}
