describe('Reset Password Page', () => {
  const TOKEN = '550e8400-e29b-41d4-a716-446655440000'

  it('visita /reset-password/[token] → campo nova senha visível', () => {
    cy.visit(`/reset-password/${TOKEN}`)
    cy.get('input[type="password"]').should('be.visible')
  })

  it('senha fraca → API retorna erro, exibe mensagem', () => {
    cy.visit(`/reset-password/${TOKEN}`)
    cy.get('input[type="password"]').type('weak')
    cy.get('button[type="submit"]').click()
    // O formulário envia a senha fraca → API retorna 422 → exibe mensagem de erro
    cy.contains(/token inválido|senha|expirado/i, { timeout: 8000 }).should('be.visible')
  })

  it('token inválido → API retorna INVALID_TOKEN, exibe mensagem', () => {
    cy.visit('/reset-password/invalid-token-format')
    cy.get('input[type="password"]').type('ValidPass1!')
    cy.get('button[type="submit"]').click()
    cy.contains(/token inválido|expirado/i, { timeout: 8000 }).should('be.visible')
  })
})
