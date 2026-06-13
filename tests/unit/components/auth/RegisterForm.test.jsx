import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import RegisterForm from '@/components/auth/RegisterForm'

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

describe('RegisterForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    global.fetch = vi.fn()
  })

  it('renderiza campos name, email e senha', () => {
    render(<RegisterForm />)
    expect(screen.getByPlaceholderText('Seu nome')).toBeTruthy()
    expect(screen.getByPlaceholderText(/voce@empresa/i)).toBeTruthy()
    expect(screen.getByPlaceholderText(/mín\. 8 chars/i)).toBeTruthy()
  })

  it('renderiza botão "Criar conta"', () => {
    render(<RegisterForm />)
    expect(screen.getByRole('button', { name: /criar conta/i })).toBeTruthy()
  })

  it('submit válido chama fetch POST /api/auth/register', async () => {
    global.fetch.mockResolvedValue({
      json: () => Promise.resolve({ success: true }),
    })
    mockSignIn.mockResolvedValue({ ok: true, error: null })

    render(<RegisterForm />)

    await userEvent.type(screen.getByPlaceholderText('Seu nome'), 'Test User')
    await userEvent.type(screen.getByPlaceholderText(/voce@empresa/i), 'test@example.com')
    await userEvent.type(screen.getByPlaceholderText(/mín\. 8 chars/i), 'Secure1!pass')

    await userEvent.click(screen.getByRole('button', { name: /criar conta/i }))

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/auth/register',
        expect.objectContaining({ method: 'POST' })
      )
    })
  })

  it('resposta 409 (EMAIL_EXISTS) → exibe mensagem de erro', async () => {
    global.fetch.mockResolvedValue({
      json: () => Promise.resolve({
        success: false,
        error: { code: 'EMAIL_EXISTS', message: 'Este email já está cadastrado', field: 'email' },
      }),
    })

    render(<RegisterForm />)

    await userEvent.type(screen.getByPlaceholderText('Seu nome'), 'Test User')
    await userEvent.type(screen.getByPlaceholderText(/voce@empresa/i), 'existing@example.com')
    await userEvent.type(screen.getByPlaceholderText(/mín\. 8 chars/i), 'Secure1!pass')

    await userEvent.click(screen.getByRole('button', { name: /criar conta/i }))

    await waitFor(() => {
      expect(screen.getByText(/este email já está cadastrado/i)).toBeTruthy()
    })
  })

  it('loading state durante submit', async () => {
    let resolveFetch
    global.fetch.mockReturnValue(new Promise(r => { resolveFetch = r }))

    render(<RegisterForm />)

    await userEvent.type(screen.getByPlaceholderText('Seu nome'), 'Test User')
    await userEvent.type(screen.getByPlaceholderText(/voce@empresa/i), 'test@example.com')
    await userEvent.type(screen.getByPlaceholderText(/mín\. 8 chars/i), 'Secure1!pass')

    await userEvent.click(screen.getByRole('button', { name: /criar conta/i }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /criando conta/i })).toBeDisabled()
    })

    resolveFetch({ json: () => Promise.resolve({ success: true }) })
  })

  it('erro de RATE_LIMITED → exibe mensagem adequada', async () => {
    global.fetch.mockResolvedValue({
      json: () => Promise.resolve({
        success: false,
        error: { code: 'RATE_LIMITED', message: 'Muitas tentativas' },
      }),
    })

    render(<RegisterForm />)

    await userEvent.type(screen.getByPlaceholderText('Seu nome'), 'Test User')
    await userEvent.type(screen.getByPlaceholderText(/voce@empresa/i), 'test@example.com')
    await userEvent.type(screen.getByPlaceholderText(/mín\. 8 chars/i), 'Secure1!pass')

    await userEvent.click(screen.getByRole('button', { name: /criar conta/i }))

    await waitFor(() => {
      expect(screen.getByText(/muitas tentativas/i)).toBeTruthy()
    })
  })
})
