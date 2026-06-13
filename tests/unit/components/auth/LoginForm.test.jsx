import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LoginForm from '@/components/auth/LoginForm'

const mockSignIn = vi.fn()
const mockPush = vi.fn()
const mockRefresh = vi.fn()

vi.mock('next-auth/react', () => ({
  signIn: (...args) => mockSignIn(...args),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: vi.fn(), refresh: mockRefresh }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/',
  redirect: vi.fn(),
}))

describe('LoginForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renderiza campos email e senha', () => {
    render(<LoginForm />)
    expect(screen.getByPlaceholderText(/voce@empresa/i)).toBeTruthy()
    expect(screen.getByPlaceholderText('••••••••')).toBeTruthy()
  })

  it('renderiza botão "Entrar"', () => {
    render(<LoginForm />)
    expect(screen.getByRole('button', { name: /entrar/i })).toBeTruthy()
  })

  it('submit válido chama signIn com credentials', async () => {
    mockSignIn.mockResolvedValue({ ok: true, error: null })
    render(<LoginForm />)

    await userEvent.type(screen.getByPlaceholderText(/voce@empresa/i), 'user@example.com')
    await userEvent.type(screen.getByPlaceholderText('••••••••'), 'Password1!')
    await userEvent.click(screen.getByRole('button', { name: /entrar/i }))

    await waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith('credentials', {
        email: 'user@example.com',
        password: 'Password1!',
        redirect: false,
      })
    })
  })

  it('exibe loading state durante submit (botão desabilitado)', async () => {
    let resolveSignIn
    mockSignIn.mockReturnValue(new Promise(r => { resolveSignIn = r }))

    render(<LoginForm />)
    await userEvent.type(screen.getByPlaceholderText(/voce@empresa/i), 'user@example.com')
    await userEvent.type(screen.getByPlaceholderText('••••••••'), 'pass')
    await userEvent.click(screen.getByRole('button', { name: /entrar/i }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /entrando/i })).toBeDisabled()
    })

    resolveSignIn({ ok: true, error: null })
  })

  it('erro RATE_LIMITED → exibe mensagem de limite', async () => {
    mockSignIn.mockResolvedValue({ ok: false, error: 'RATE_LIMITED' })
    render(<LoginForm />)

    await userEvent.type(screen.getByPlaceholderText(/voce@empresa/i), 'user@example.com')
    await userEvent.type(screen.getByPlaceholderText('••••••••'), 'pass')
    await userEvent.click(screen.getByRole('button', { name: /entrar/i }))

    await waitFor(() => {
      expect(screen.getByText(/muitas tentativas/i)).toBeTruthy()
    })
  })

  it('erro de credenciais → exibe mensagem', async () => {
    mockSignIn.mockResolvedValue({ ok: false, error: 'CredentialsSignin' })
    render(<LoginForm />)

    await userEvent.type(screen.getByPlaceholderText(/voce@empresa/i), 'user@example.com')
    await userEvent.type(screen.getByPlaceholderText('••••••••'), 'wrongpass')
    await userEvent.click(screen.getByRole('button', { name: /entrar/i }))

    await waitFor(() => {
      expect(screen.getByText(/email ou senha incorretos/i)).toBeTruthy()
    })
  })
})
