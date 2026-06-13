import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ResetPasswordForm from '@/components/auth/ResetPasswordForm'

const mockPush = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/',
  redirect: vi.fn(),
}))

const TOKEN = '550e8400-e29b-41d4-a716-446655440000'

describe('ResetPasswordForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    global.fetch = vi.fn()
  })

  it('renderiza campo nova senha', () => {
    render(<ResetPasswordForm token={TOKEN} />)
    expect(screen.getByPlaceholderText(/mín\. 8 chars/i)).toBeTruthy()
  })

  it('renderiza botão de salvar', () => {
    render(<ResetPasswordForm token={TOKEN} />)
    expect(screen.getByRole('button', { name: /salvar nova senha/i })).toBeTruthy()
  })

  it('submit válido → chama fetch POST /api/auth/reset-password com token', async () => {
    global.fetch.mockResolvedValue({
      json: () => Promise.resolve({ success: true, data: { message: 'Senha redefinida com sucesso.' } }),
    })

    render(<ResetPasswordForm token={TOKEN} />)

    await userEvent.type(screen.getByPlaceholderText(/mín\. 8 chars/i), 'NewPass1!secure')
    await userEvent.click(screen.getByRole('button', { name: /salvar nova senha/i }))

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/auth/reset-password',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ token: TOKEN, password: 'NewPass1!secure' }),
        })
      )
    })
  })

  it('resposta de erro → exibe mensagem', async () => {
    global.fetch.mockResolvedValue({
      json: () => Promise.resolve({
        success: false,
        error: { message: 'Token inválido ou expirado.' },
      }),
    })

    render(<ResetPasswordForm token={TOKEN} />)

    await userEvent.type(screen.getByPlaceholderText(/mín\. 8 chars/i), 'SomePass1!')
    await userEvent.click(screen.getByRole('button', { name: /salvar nova senha/i }))

    await waitFor(() => {
      expect(screen.getByText(/token inválido ou expirado/i)).toBeTruthy()
    })
  })

  it('loading state durante submit', async () => {
    let resolveFetch
    global.fetch.mockReturnValue(new Promise(r => { resolveFetch = r }))

    render(<ResetPasswordForm token={TOKEN} />)

    await userEvent.type(screen.getByPlaceholderText(/mín\. 8 chars/i), 'SomePass1!')
    await userEvent.click(screen.getByRole('button', { name: /salvar nova senha/i }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /salvando/i })).toBeDisabled()
    })

    resolveFetch({ json: () => Promise.resolve({ success: true }) })
  })

  it('após sucesso redireciona para /login?reset=1', async () => {
    global.fetch.mockResolvedValue({
      json: () => Promise.resolve({ success: true, data: { message: 'ok' } }),
    })

    render(<ResetPasswordForm token={TOKEN} />)

    await userEvent.type(screen.getByPlaceholderText(/mín\. 8 chars/i), 'NewPass1!secure')
    await userEvent.click(screen.getByRole('button', { name: /salvar nova senha/i }))

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/login?reset=1')
    })
  })
})
