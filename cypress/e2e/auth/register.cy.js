describe('Register Page', () => {
  it('visita /register → título "Criar conta" visível', () => {
    cy.visit('/register')
    cy.contains(/criar conta/i).should('be.visible')
  })

  it('submete formulário vazio → campos required disparam validação nativa', () => {
    cy.visit('/register')
    cy.get('button[type="submit"]').click()
    // HTML5 required validation impede submit
    cy.url().should('include', '/register')
  })

  it('email inválido → validação nativa do browser', () => {
    cy.visit('/register')
    cy.get('input[placeholder="Seu nome"]').type('Test User')
    cy.get('input[type="email"]').type('not-an-email')
    cy.get('button[type="submit"]').click()
    cy.url().should('include', '/register')
  })

  it('senha fraca → API retorna 422, exibe erro na tela', () => {
    cy.visit('/register')
    cy.get('input[placeholder="Seu nome"]').type('Test User')
    cy.get('input[type="email"]').type('test@example.com')
    cy.get('input[placeholder*="Mín. 8 chars"]').type('weak')
    cy.get('button[type="submit"]').click()
    // A senha fraca é enviada ao servidor → 422 → exibe mensagem
    cy.contains(/mínimo|caractere|senha/i, { timeout: 5000 }).should('be.visible')
  })

  it('senhas não coincidem → RegisterForm não tem confirmação (single field), testa campo único', () => {
    // O RegisterForm atual tem apenas 1 campo de senha (sem confirmação)
    // Este teste documenta o comportamento atual
    cy.visit('/register')
    cy.get('input[placeholder*="Mín. 8 chars"]').should('exist')
  })
})
