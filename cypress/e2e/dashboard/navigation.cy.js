/**
 * Testes de navegação do dashboard.
 *
 * NOTA: Estes testes dependem de servidor rodando (npm run dev) e de um usuário
 * admin seed no banco de dados (npm run seed + criar usuário admin manualmente).
 *
 * Para executar:
 * 1. Configure .env.local com MONGODB_URI e AUTH_SECRET
 * 2. Execute `npm run seed` para criar as roles
 * 3. Crie um usuário admin via /register e atribua a role 'admin'
 * 4. Execute `npm run dev` em outra aba
 * 5. Execute `npm run cypress:run` ou `npm run cypress:open`
 *
 * O que deve ser testado aqui (com auth real):
 * - Login com admin válido → redireciona para /dashboard
 * - Dashboard exibe sidebar com links de navegação
 * - Admin vê links de Usuários e Roles no menu
 * - Logout redireciona para /login
 * - Usuário não-admin não vê links de admin
 */

describe('Dashboard Navigation (requires seed + running server)', () => {
  it.skip('login admin → sidebar visível com links de Usuários e Roles', () => {
    // Requer: usuário admin no DB com credenciais conhecidas
    cy.login('admin@arcvex.com', 'AdminPass1!')
    cy.url().should('include', '/dashboard')
    cy.contains('Usuários').should('be.visible')
    cy.contains('Roles').should('be.visible')
  })

  it.skip('navega para /settings/users via sidebar', () => {
    cy.login('admin@arcvex.com', 'AdminPass1!')
    cy.contains('Usuários').click()
    cy.url().should('include', '/settings/users')
  })

  it.skip('navega para /settings/roles via sidebar', () => {
    cy.login('admin@arcvex.com', 'AdminPass1!')
    cy.contains('Roles').click()
    cy.url().should('include', '/settings/roles')
  })

  it.skip('logout redireciona para /login', () => {
    cy.login('admin@arcvex.com', 'AdminPass1!')
    cy.contains('Sair').click()
    cy.url().should('include', '/login')
  })
})
