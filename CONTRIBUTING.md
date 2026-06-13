# Guia de Contribuição — Arcvex

Obrigado por considerar contribuir com o Arcvex! Este guia cobre contribuições ao **Core** e criação de **módulos**.

## Tipos de contribuição

| Tipo | Onde | Como |
|------|------|------|
| Bug no Core | Este repositório | Abra uma issue + PR |
| Melhoria no Core | Este repositório | Abra uma issue primeiro |
| Novo módulo | Repositório próprio | Siga o guia abaixo |
| Adicionar módulo ao marketplace | arcvex-dev/registry | PR para registry.json |
| Documentação | Este repositório | PR direto |

---

## Contribuindo com o Core

### 1. Fork e clone

```bash
git clone https://github.com/SEU_USUARIO/arcvex.git
cd arcvex
npm install
cp .env.example .env.local
# Edite .env.local com suas credenciais
npm run dev
```

### 2. Padrões obrigatórios

- **Linguagem:** JavaScript/JSX apenas — sem TypeScript
- **Sem comentários óbvios** — código autodocumentado
- **Validação Zod** em todo Route Handler
- **EventBus** para comunicação — nunca imports diretos entre módulos
- **Testes** para lógica de negócio nova (quando a suite de testes existir)

### 3. Commits

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: adiciona endpoint de busca no marketplace
fix: corrige rate limit no login em IPv6
docs: atualiza guia do SDK com exemplo de events
refactor: simplifica loader de módulos
```

### 4. Pull Request

- Descreva O QUÊ mudou e POR QUÊ
- Inclua prints se a mudança for visual
- Referencie a issue relacionada: `Closes #42`
- PR pequenos são preferidos a PRs gigantes

---

## Criando um módulo

Leia [docs/SDK.md](docs/SDK.md) para o guia completo.

### Resumo rápido

```bash
# 1. Scaffold
npx arcvex create-module

# 2. Desenvolva localmente
cp -r module-meu-modulo/ ../arcvex/modules/
cd ../arcvex && npm run dev

# 3. Valide
npx arcvex validate

# 4. Publique no GitHub com tag semver
git tag v1.0.0 && git push --tags

# 5. Abra PR para arcvex-dev/registry
```

### Critérios de aprovação no marketplace

Para que um módulo seja aprovado no registry oficial:

- [ ] Código open-source (MIT ou Apache 2.0)
- [ ] `module.json` válido e completo
- [ ] Permissões específicas (sem `*` em módulos públicos)
- [ ] Sem coletas de dados não declaradas
- [ ] Models prefixados com o ID do módulo
- [ ] Sem imports diretos de outros módulos
- [ ] README com descrição, instalação e screenshots
- [ ] Versão semântica (semver)

### Módulos verificados ✅

Módulos com o badge "Verificado" passaram por revisão mais rigorosa:
- Auditoria de segurança básica
- Testes automatizados
- Compatibilidade confirmada com a versão atual do Core

Para solicitar verificação, abra uma issue em arcvex-dev/registry.

---

## Reportando bugs

### Bug no Core

Abra uma issue com:
- Versão do Core (`npm list next`)
- Sistema operacional
- Passos para reproduzir
- Comportamento esperado vs. atual
- Logs relevantes

### Vulnerabilidade de segurança

**Não abra uma issue pública.** Envie email para: security@arcvex.dev

Inclua:
- Descrição da vulnerabilidade
- Passos para reproduzir
- Impacto potencial
- Sugestão de correção (opcional)

Respondemos em até 48h e creditamos o reporter no CHANGELOG.

---

## Código de Conduta

- Seja respeitoso nas discussões
- Críticas ao código são bem-vindas; críticas à pessoa não
- Aceite que decisões de arquitetura do Core são do time principal
- Módulos com conteúdo prejudicial não serão aprovados

---

## Dúvidas?

- GitHub Discussions: github.com/arcvex-dev/arcvex/discussions
- Issues: para bugs e feature requests específicos
