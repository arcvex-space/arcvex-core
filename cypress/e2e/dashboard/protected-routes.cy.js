describe('Protected Routes', () => {
  it('GET /dashboard sem auth → redireciona para /login', () => {
    cy.visit('/dashboard')
    cy.url().should('include', '/login')
  })

  it('GET /settings sem auth → redireciona para /login', () => {
    cy.visit('/settings')
    cy.url().should('include', '/login')
  })

  it('GET /settings/users sem auth → redireciona para /login', () => {
    cy.visit('/settings/users')
    cy.url().should('include', '/login')
  })

  it('GET /settings/roles sem auth → redireciona para /login', () => {
    cy.visit('/settings/roles')
    cy.url().should('include', '/login')
  })
})
