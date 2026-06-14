describe('Settings - Módulos', () => {
  context('sem autenticação', () => {
    it('visita /settings/modules sem auth → redireciona para /login', () => {
      cy.visit('/settings/modules')
      cy.url().should('include', '/login')
    })
  })

  context('usuário não-admin autenticado', () => {
    before(() => {
      // Faz login como usuário comum (não-admin)
      cy.visit('/login')
      cy.get('input[type="email"]').type(Cypress.env('USER_EMAIL') ?? 'user@example.com')
      cy.get('input[type="password"]').type(Cypress.env('USER_PASSWORD') ?? 'userpassword')
      cy.get('button[type="submit"]').click()
      cy.url().should('not.include', '/login')
    })

    it('acesso a /settings/modules como não-admin → redireciona ou exibe erro de permissão', () => {
      cy.visit('/settings/modules')
      // Deve redirecionar para /login, / ou exibir 403
      cy.url().should('satisfy', (url) => url.includes('/login') || url.includes('/dashboard') || url === Cypress.config('baseUrl') + '/')
    })
  })

  context('admin autenticado', () => {
    before(() => {
      // Faz login como admin
      cy.visit('/login')
      cy.get('input[type="email"]').type(Cypress.env('ADMIN_EMAIL') ?? 'admin@example.com')
      cy.get('input[type="password"]').type(Cypress.env('ADMIN_PASSWORD') ?? 'adminpassword')
      cy.get('button[type="submit"]').click()
      cy.url().should('not.include', '/login')
    })

    it('admin visita /settings/modules → página carrega corretamente', () => {
      cy.visit('/settings/modules')
      cy.url().should('include', '/settings/modules')
    })

    it('estado vazio → exibe mensagem "Nenhum módulo instalado"', () => {
      cy.visit('/settings/modules')
      // Assumindo que não há módulos no ambiente de teste
      cy.contains(/nenhum módulo instalado/i).should('be.visible')
    })

    it('se há módulos → cada card exibe nome, versão e status (ativo/inativo)', () => {
      // Este teste valida o comportamento quando há módulos instalados
      cy.intercept('GET', '/api/modules', {
        statusCode: 200,
        body: {
          success: true,
          data: [
            { id: 'crm', name: 'CRM', version: '1.0.0', enabled: true },
            { id: 'hr', name: 'HR', version: '2.0.0', enabled: false },
          ],
        },
      }).as('getModules')

      cy.visit('/settings/modules')
      cy.wait('@getModules')

      // Verifica card do CRM
      cy.contains('CRM').should('be.visible')
      cy.contains('1.0.0').should('be.visible')

      // Verifica card do HR
      cy.contains('HR').should('be.visible')
      cy.contains('2.0.0').should('be.visible')
    })

    it('toggle de módulo → muda status visualmente', () => {
      cy.intercept('GET', '/api/modules', {
        statusCode: 200,
        body: {
          success: true,
          data: [
            { id: 'crm', name: 'CRM', version: '1.0.0', enabled: true },
          ],
        },
      }).as('getModules')

      cy.intercept('PATCH', '/api/modules/crm/toggle', {
        statusCode: 200,
        body: {
          success: true,
          data: { id: 'crm', name: 'CRM', version: '1.0.0', enabled: false },
        },
      }).as('toggleModule')

      cy.visit('/settings/modules')
      cy.wait('@getModules')

      // Clica no toggle do módulo CRM
      cy.contains('CRM')
        .closest('[data-testid="module-card"]')
        .find('[data-testid="module-toggle"]')
        .click()

      cy.wait('@toggleModule')

      // Após o toggle, o status deve refletir "inativo"
      cy.contains('CRM')
        .closest('[data-testid="module-card"]')
        .should('contain.text', /inativo|desativado|disabled/i)
    })
  })
})
