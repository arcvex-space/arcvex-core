# Jornadas do Usuário — Arcvex

Três perfis de usuário com fluxos completos do primeiro acesso ao valor percebido.

---

## 👑 Administrador — Monta e configura a plataforma

### Jornada completa

```
1. Primeiro acesso
   → Acessa /setup (wizard de primeira vez)
   → Define nome da instância
   → Cria conta admin (email + senha forte)
   → Redireciona para /dashboard

2. Dashboard vazio
   → Vê mensagem de boas-vindas
   → Sugestões de módulos populares para instalar
   → Atalho para /marketplace

3. Explora o Marketplace
   → Navega por categorias (Vendas, Financeiro, RH...)
   → Lê descrição e screenshots do módulo CRM
   → Verifica dependências (nenhuma neste caso)
   → Clica "Instalar"

4. Instalação do módulo
   → Loading: "Baixando CRM v1.2.0..."
   → Loading: "Verificando dependências..."
   → Loading: "Registrando permissões..."
   → Sucesso: "CRM instalado com sucesso!"
   → Item "CRM" aparece no menu lateral

5. Configura permissões
   → Vai para /settings/roles
   → Cria role "Vendedor" com permissions: crm:contacts:*, crm:deals:*
   → Salva

6. Convida equipe
   → Vai para /settings/users
   → Clica "Convidar usuário"
   → Digita email, seleciona role "Vendedor"
   → Sistema envia email com link de ativação

7. ✅ Valor entregue
   → Equipe recebe email, acessa a plataforma, usa o CRM
   → Admin vê logs de atividade em /settings/modules/crm/logs
```

### Telas necessárias
- `/setup` — wizard inicial
- `/dashboard` — home do admin
- `/marketplace` — catálogo de módulos
- `/settings/modules` — módulos instalados
- `/settings/roles` — gestão de roles
- `/settings/users` — gestão de usuários
- `/settings/users/invite` — formulário de convite

---

## 👤 Usuário Final — Usa os módulos instalados

### Jornada completa

```
1. Recebe convite por email
   → Email: "Você foi convidado para o Acme no Arcvex"
   → Clica no link (token de 24h)
   → Redireciona para /auth/invite/accept

2. Define senha e ativa conta
   → Formulário: nova senha (com validação de força)
   → Aceita termos
   → Conta ativada → login automático

3. Primeiro acesso ao dashboard
   → Vê menu lateral com apenas o que tem permissão
   → Role "Vendedor" → vê "CRM" no menu
   → Não vê "Marketplace", "Usuários", "Roles"

4. Usa o módulo CRM
   → Acessa /crm
   → Cria primeiro contato
   → Abre pipeline de deals
   → Marca deal como ganho

5. ✅ Valor entregue
   → Usuário nunca percebe que existe um "sistema modular"
   → A experiência é idêntica a qualquer SaaS
```

### Telas necessárias
- `/auth/invite/accept` — ativação por convite
- `/auth/login` — login padrão
- `/dashboard` — home do usuário
- `/crm` — módulo CRM (injetado pelo módulo)

---

## ⚡ Developer — Cria e publica módulos

### Jornada completa

```
1. Instala o SDK e scaffolda o módulo
   npx arcvex create-module
   → "Nome do módulo?" → blog
   → "Categoria?" → conteúdo
   → Cria estrutura em ./module-blog/

2. Desenvolve localmente
   → Copia pasta module-blog/ para modules/ do Core
   → npm run dev no Core
   → Módulo aparece no menu automaticamente (hot reload)
   → Itera: edita código → vê resultado no browser

3. Valida antes de publicar
   npx arcvex validate
   → "✅ module.json válido"
   → "✅ Permissões declaradas"
   → "✅ Eventos documentados"
   → "⚠️  Ícone não encontrado em assets/icon.svg" ← corrige

4. Publica no GitHub
   → Cria repositório arcvex-dev/module-blog
   → git push + git tag v1.0.0
   → GitHub Actions:
       → roda testes
       → gera module-blog-1.0.0.zip
       → cria GitHub Release

5. Submete para o Marketplace
   → Faz fork de arcvex-dev/registry
   → Adiciona entrada em registry.json:
     {
       "id": "blog",
       "name": "Blog",
       "version": "1.0.0",
       "author": "seu-github",
       "download_url": "https://github.com/.../releases/download/v1.0.0/module-blog.zip",
       "category": "conteúdo"
     }
   → Abre PR para arcvex-dev/registry

6. Review e aprovação
   → Time Arcvex revisa PR
   → Verifica: module.json, segurança, código
   → Merge → disponível para todos os usuários

7. ✅ Valor entregue
   → Módulo aparece no Marketplace
   → Qualquer instância Arcvex pode instalar com 1 clique
   → Developer recebe crédito e visibilidade na comunidade
```

### Ferramentas necessárias
- `npx arcvex create-module` — scaffold interativo
- `arcvex validate` — validação local
- Template GitHub: `arcvex-dev/module-template`
- GitHub Actions: `.github/workflows/release.yml`
- Guia completo: [SDK.md](SDK.md)

---

## Fluxo de permissões (diagrama)

```
Requisição chega em /crm/contacts
         ↓
middleware.js → tem sessão? → não → /login
         ↓ sim
Route Handler → auth() → pega roles do JWT
         ↓
hasPermission('crm:contacts:read') → não → 403
         ↓ sim
Retorna dados dos contatos
```

---

## Estados de erro que cada jornada deve tratar

| Jornada | Erro | Comportamento esperado |
|---------|------|----------------------|
| Admin | Módulo já instalado | Mensagem clara, não instala duas vezes |
| Admin | Dependência faltando | Lista as dependências necessárias |
| Admin | Registry offline | Usa cache local, avisa que pode estar desatualizado |
| Usuário | Link de convite expirado | Página de erro com botão "Solicitar novo convite" |
| Usuário | Sem permissão | Redireciona para home, sem revelar que a rota existe |
| Developer | `module.json` inválido | `arcvex validate` lista todos os erros com linha |
| Developer | Versão conflitante | Erro claro pedindo para incrementar semver |
