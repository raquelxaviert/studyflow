# Git Workflow e Convenções

## 🌿 Estratégia de Branches

### Branch Principal
- `main` - Código estável e deployável

### Branches de Feature
- `feature/nome-da-feature` - Para desenvolvimento de novas funcionalidades
- Exemplo: `feature/crud-materias`, `feature/cronometro-ui`

### Convenção de Nomenclatura
```
feature/[tipo]-[descricao-breve]
feature/backend-crud-materias
feature/frontend-timer-component
feature/ui-dashboard-charts
```

## 📝 Convenções de Commit

### Formato Padrão
```
tipo(escopo): descrição breve

Descrição mais detalhada (opcional)

Referência de issue: #123
```

### Tipos de Commit
- `feat` - Nova funcionalidade
- `fix` - Correção de bug  
- `docs` - Documentação
- `style` - Formatação, CSS
- `refactor` - Refatoração de código
- `test` - Testes
- `chore` - Tarefas de build, dependências

### Exemplos
```bash
feat(backend): adiciona CRUD de matérias

Implementa endpoints REST para gerenciar matérias:
- GET /api/subjects
- POST /api/subjects  
- PUT /api/subjects/:id
- DELETE /api/subjects/:id

Closes #2

fix(frontend): corrige validação do formulário de matéria

O campo nome não estava sendo validado corretamente.

Fixes #15

docs: atualiza README com instruções de setup

Adiciona seção de pré-requisitos e passos de instalação.
```

## 🔄 Workflow de Desenvolvimento

### 1. Pegar uma Issue
```bash
# Atualizar branch main
git checkout main
git pull origin main

# Criar nova branch
git checkout -b feature/crud-materias
```

### 2. Desenvolver
```bash
# Fazer commits frequentes
git add .
git commit -m "feat(backend): adiciona modelo Subject no Prisma"

git add .  
git commit -m "feat(backend): implementa endpoints GET e POST para subjects"
```

### 3. Antes do Push
```bash
# Verificar se há atualizações na main
git checkout main
git pull origin main
git checkout feature/crud-materias

# Fazer rebase (opcional, mas recomendado)
git rebase main
```

### 4. Criar Pull Request
```bash
# Fazer push da branch
git push origin feature/crud-materias
```

## 📋 Template de Pull Request

Crie o arquivo `.github/pull_request_template.md`:

```markdown
## 📝 Descrição
Descreva as mudanças implementadas

## 🎯 Issue Relacionada
Closes #[número da issue]

## ✅ Checklist
- [ ] Código testado localmente
- [ ] Testes unitários passando (se aplicável)
- [ ] Código segue padrões de estilo do projeto
- [ ] Documentação atualizada (se necessário)
- [ ] Review próprio do código realizado

## 🖼️ Screenshots (se aplicável)
Adicione prints da UI implementada

## 🧪 Como Testar
1. Faça checkout da branch
2. Execute `npm install` 
3. Execute `npm run dev`
4. Acesse [funcionalidade específica]
5. Teste [casos específicos]

## 💭 Observações
Adicione qualquer informação adicional relevante
```

## 🔍 Code Review Guidelines

### Para quem faz Review
- [ ] Código está limpo e legível
- [ ] Lógica está correta
- [ ] Não há código duplicado
- [ ] Tratamento de erros adequado
- [ ] Performance é aceitável
- [ ] Segue padrões do projeto

### Tipos de Comentário
- **Sugestão:** `Suggestion: Poderia usar map() aqui em vez de forEach`
- **Nitpick:** `Nitpick: Faltou um espaço aqui`
- **Issue:** `Issue: Essa função pode causar vazamento de memória`
- **Pergunta:** `Question: Por que escolheu essa abordagem?`

### Aprovação
- ✅ **Approve** - Código está pronto para merge
- 💭 **Comment** - Comentários mas sem bloquear
- ❌ **Request Changes** - Mudanças necessárias antes do merge

## 🚀 Merge e Deploy

### Processo de Merge
1. **Review aprovado** por pelo menos 1 membro
2. **Todos os checks passando** (tests, lint)
3. **Conflitos resolvidos**
4. **Squash and merge** (para manter histórico limpo)

### Após o Merge
```bash
# Limpar branch local
git checkout main
git pull origin main
git branch -d feature/crud-materias

# Limpar branch remota (automático com GitHub)
```

## 🏷️ Versionamento

### Durante Desenvolvimento
- `0.1.0` - Setup inicial
- `0.2.0` - CRUD de matérias  
- `0.3.0` - Sistema de cronômetro
- `0.4.0` - Dashboard básico

### Para Release
- `1.0.0` - MVP completo
- `1.1.0` - Novas features
- `1.0.1` - Bug fixes

## 🆘 Comandos Úteis

```bash
# Ver status das branches
git branch -a

# Ver histórico de commits
git log --oneline --graph

# Desfazer último commit (mantém mudanças)
git reset --soft HEAD~1

# Stash mudanças temporariamente  
git stash
git stash pop

# Ver diferenças
git diff
git diff --staged

# Atualizar branch com main
git checkout feature/minha-branch
git rebase main
```
