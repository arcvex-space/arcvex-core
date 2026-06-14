// ─────────────────────────────────────────────────────────────────────────────
// Fase 3 — TDD: spec do Marketplace
// ─────────────────────────────────────────────────────────────────────────────

describe('Marketplace', () => {
  // ─── Sem autenticação ──────────────────────────────────────────────────────

  context('sem autenticação', () => {
    it('redireciona para /login se não autenticado', () => {
      cy.visit('/marketplace')
      cy.url().should('include', '/login')
    })
  })

  // ─── Admin autenticado ─────────────────────────────────────────────────────

  context('admin autenticado', () => {
    before(() => {
      cy.visit('/login')
      cy.get('input[type="email"]').type(Cypress.env('ADMIN_EMAIL') ?? 'admin@example.com')
      cy.get('input[type="password"]').type(Cypress.env('ADMIN_PASSWORD') ?? 'adminpassword')
      cy.get('button[type="submit"]').click()
      cy.url().should('not.include', '/login')
    })

    it.skip('página /marketplace carrega para admin (estrutura)', () => {
      // Requer auth real e DB com registry remoto disponível.
      // Ao carregar, a página deve exibir:
      // - Título "Marketplace" ou similar
      // - Lista de módulos disponíveis no registry
      // - Filtros por categoria
      // - Campo de busca
      cy.visit('/marketplace')
      cy.url().should('include', '/marketplace')
      cy.contains(/marketplace/i).should('be.visible')
    })

    it.skip('admin vê lista de módulos do registry', () => {
      // Requer registry remoto disponível (REGISTRY_URL configurado).
      // Intercepta a chamada ao registry para garantir módulos visíveis.
      cy.intercept('GET', '/api/marketplace', {
        statusCode: 200,
        body: {
          success: true,
          data: [
            {
              id: 'crm',
              name: 'CRM',
              version: '1.2.0',
              author: 'arcvex-dev',
              description: 'Gerenciamento de clientes',
              category: 'vendas',
              tags: ['crm', 'clientes', 'vendas'],
              installed: false,
              installedVersion: null,
            },
            {
              id: 'hr',
              name: 'Recursos Humanos',
              version: '2.0.0',
              author: 'arcvex-dev',
              description: 'Gestão de RH',
              category: 'rh',
              tags: ['hr', 'rh'],
              installed: false,
              installedVersion: null,
            },
          ],
          meta: { cachedAt: Date.now() },
        },
      }).as('getMarketplace')

      cy.visit('/marketplace')
      cy.wait('@getMarketplace')

      cy.contains('CRM').should('be.visible')
      cy.contains('Recursos Humanos').should('be.visible')
    })

    it.skip('módulo instalado exibe badge "Instalado"', () => {
      cy.intercept('GET', '/api/marketplace', {
        statusCode: 200,
        body: {
          success: true,
          data: [
            {
              id: 'crm',
              name: 'CRM',
              version: '1.2.0',
              installed: true,
              installedVersion: '1.0.0',
            },
          ],
          meta: { cachedAt: Date.now() },
        },
      }).as('getMarketplace')

      cy.visit('/marketplace')
      cy.wait('@getMarketplace')

      cy.contains('CRM')
        .closest('[data-testid="marketplace-card"]')
        .should('contain.text', /instalado/i)
    })

    it.skip('módulo não instalado exibe botão "Instalar"', () => {
      cy.intercept('GET', '/api/marketplace', {
        statusCode: 200,
        body: {
          success: true,
          data: [
            {
              id: 'crm',
              name: 'CRM',
              version: '1.2.0',
              installed: false,
              installedVersion: null,
            },
          ],
          meta: { cachedAt: Date.now() },
        },
      }).as('getMarketplace')

      cy.visit('/marketplace')
      cy.wait('@getMarketplace')

      cy.contains('CRM')
        .closest('[data-testid="marketplace-card"]')
        .find('[data-testid="install-btn"]')
        .should('be.visible')
        .and('contain.text', /instalar/i)
    })

    it.skip('clicar em Instalar → loading → sucesso → badge muda para "Instalado"', () => {
      cy.intercept('GET', '/api/marketplace', {
        statusCode: 200,
        body: {
          success: true,
          data: [
            {
              id: 'crm',
              name: 'CRM',
              version: '1.2.0',
              installed: false,
              installedVersion: null,
            },
          ],
          meta: { cachedAt: Date.now() },
        },
      }).as('getMarketplace')

      cy.intercept('POST', '/api/modules/install', {
        statusCode: 201,
        body: {
          success: true,
          data: { id: 'crm', name: 'CRM', version: '1.2.0', enabled: true },
        },
      }).as('installModule')

      cy.visit('/marketplace')
      cy.wait('@getMarketplace')

      cy.contains('CRM')
        .closest('[data-testid="marketplace-card"]')
        .find('[data-testid="install-btn"]')
        .click()

      // Loading state
      cy.contains('CRM')
        .closest('[data-testid="marketplace-card"]')
        .find('[data-testid="install-btn"]')
        .should('be.disabled')

      cy.wait('@installModule')

      // Após instalação, badge "Instalado" deve aparecer
      cy.contains('CRM')
        .closest('[data-testid="marketplace-card"]')
        .should('contain.text', /instalado/i)
    })

    it.skip('filtro por categoria funciona', () => {
      cy.intercept('GET', '/api/marketplace*', (req) => {
        const url = new URL(req.url)
        const category = url.searchParams.get('category')
        const modules = [
          { id: 'crm', name: 'CRM', version: '1.2.0', category: 'vendas', installed: false, installedVersion: null },
          { id: 'hr', name: 'Recursos Humanos', version: '2.0.0', category: 'rh', installed: false, installedVersion: null },
        ]
        const filtered = category ? modules.filter(m => m.category === category) : modules
        req.reply({ statusCode: 200, body: { success: true, data: filtered, meta: { cachedAt: Date.now() } } })
      }).as('getMarketplace')

      cy.visit('/marketplace')
      cy.wait('@getMarketplace')

      // Clica no filtro "vendas"
      cy.get('[data-testid="filter-categoria"]').contains(/vendas/i).click()

      cy.get('[data-testid="marketplace-card"]').should('have.length', 1)
      cy.contains('CRM').should('be.visible')
      cy.contains('Recursos Humanos').should('not.exist')
    })

    it.skip('busca por nome funciona', () => {
      cy.intercept('GET', '/api/marketplace/search*', (req) => {
        const url = new URL(req.url)
        const q = url.searchParams.get('q')?.toLowerCase() ?? ''
        const modules = [
          { id: 'crm', name: 'CRM', version: '1.2.0', installed: false, installedVersion: null },
          { id: 'hr', name: 'Recursos Humanos', version: '2.0.0', installed: false, installedVersion: null },
        ]
        const filtered = q
          ? modules.filter(m =>
              m.id.includes(q) ||
              m.name.toLowerCase().includes(q)
            )
          : modules
        req.reply({ statusCode: 200, body: { success: true, data: filtered } })
      }).as('searchMarketplace')

      cy.visit('/marketplace')

      cy.get('[data-testid="search-input"]').type('crm')

      cy.wait('@searchMarketplace')

      cy.get('[data-testid="marketplace-card"]').should('have.length', 1)
      cy.contains('CRM').should('be.visible')
    })
  })
})
