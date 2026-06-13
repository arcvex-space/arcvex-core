describe('Forgot Password Page', () => {
  it('visita /forgot-password → campo email visível', () => {
    cy.visit('/forgot-password')
    cy.get('input[type="email"]').should('be.visible')
  })

  it('email inválido → validação nativa do browser impede submit', () => {
    cy.visit('/forgot-password')
    cy.get('input[type="email"]').type('not-an-email')
    cy.get('button[type="submit"]').click()
    // Permanece na página (HTML5 validation)
    cy.url().should('include', '/forgot-password')
  })

  it('email válido → exibe mensagem de sucesso', () => {
    cy.visit('/forgot-password')
    cy.get('input[type="email"]').type('anyuser@example.com')
    cy.get('button[type="submit"]').click()
    cy.contains(/verifique seu email/i, { timeout: 8000 }).should('be.visible')
  })
})
