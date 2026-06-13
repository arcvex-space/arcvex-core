import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ForgotPasswordForm from '@/components/auth/ForgotPasswordForm'

describe('ForgotPasswordForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    global.fetch = vi.fn().mockResolvedValue({
      json: () => Promise.resolve({ success: true, data: { message: 'Se o email existir...' } }),
    })
  })

  it('renderiza campo email', () => {
    render(<ForgotPasswordForm />)
    expect(screen.getByPlaceholderText(/voce@empresa/i)).toBeTruthy()
  })

  it('renderiza botão de envio', () => {
    render(<ForgotPasswordForm />)
    expect(screen.getByRole('button', { name: /enviar link/i })).toBeTruthy()
  })

  it('submit válido → exibe mensagem de sucesso', async () => {
    render(<ForgotPasswordForm />)

    await userEvent.type(screen.getByPlaceholderText(/voce@empresa/i), 'user@example.com')
    await userEvent.click(screen.getByRole('button', { name: /enviar link/i }))

    await waitFor(() => {
      expect(screen.getByText(/verifique seu email/i)).toBeTruthy()
    })
  })

  it('exibe mensagem de sucesso SEMPRE (independente da resposta API)', async () => {
    // Simula erro na API — mas ForgotPasswordForm não trata o retorno, apenas mostra sent=true
    global.fetch.mockResolvedValue({
      json: () => Promise.resolve({ success: false }),
    })

    render(<ForgotPasswordForm />)

    await userEvent.type(screen.getByPlaceholderText(/voce@empresa/i), 'notexists@example.com')
    await userEvent.click(screen.getByRole('button', { name: /enviar link/i }))

    await waitFor(() => {
      expect(screen.getByText(/verifique seu email/i)).toBeTruthy()
    })
  })

  it('loading state durante submit', async () => {
    let resolveFetch
    global.fetch.mockReturnValue(new Promise(r => { resolveFetch = r }))

    render(<ForgotPasswordForm />)

    await userEvent.type(screen.getByPlaceholderText(/voce@empresa/i), 'user@example.com')
    await userEvent.click(screen.getByRole('button', { name: /enviar link/i }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /enviando/i })).toBeDisabled()
    })

    resolveFetch({ json: () => Promise.resolve({ success: true }) })
  })
})
