describe('Login Page', () => {
  it('visita /login → campos email e senha visíveis', () => {
    cy.visit('/login')
    cy.get('input[type="email"]').should('be.visible')
    cy.get('input[type="password"]').should('be.visible')
  })

  it('credenciais inválidas → mensagem de erro', () => {
    cy.visit('/login')
    cy.get('input[type="email"]').type('wrong@example.com')
    cy.get('input[type="password"]').type('wrongpassword')
    cy.get('button[type="submit"]').click()
    cy.contains(/email ou senha incorretos/i, { timeout: 8000 }).should('be.visible')
  })

  it('link "Esqueci a senha" navega para /forgot-password', () => {
    cy.visit('/login')
    cy.contains(/esqueceu/i).click()
    cy.url().should('include', '/forgot-password')
  })

  it('visita /dashboard sem autenticação → redireciona para /login', () => {
    cy.visit('/dashboard')
    cy.url().should('include', '/login')
  })
})
