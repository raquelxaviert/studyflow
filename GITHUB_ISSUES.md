# Issues do GitHub para Sprint 1 - StudyFlow

## Como criar as Issues no GitHub

1. Vá para a aba **Issues** do repositório
2. Clique em **New Issue**
3. Copie e cole cada issue abaixo
4. Adicione as labels apropriadas
5. Atribua para o membro responsável

---

## Issue #1: CRUD de Matérias (Full-Stack)

**Título:** [FUNCIONALIDADE 1] Sistema completo de gerenciamento de matérias

**Descrição:**
### 📋 Objetivo
Implementar funcionalidade completa para gerenciar matérias de estudo (frontend + backend).

### ✅ Critérios de Aceitação
**Backend:**
- [ ] Modelo Subject no Prisma com campos: id, nome, descrição, cor, metaHoras, anotações
- [ ] API REST completa:
  - `GET /api/subjects` - Listar matérias
  - `POST /api/subjects` - Criar matéria
  - `GET /api/subjects/:id` - Buscar matéria
  - `PUT /api/subjects/:id` - Atualizar matéria
  - `DELETE /api/subjects/:id` - Deletar matéria
- [ ] Validação de dados e tratamento de erros

**Frontend:**
- [ ] Página de listagem de matérias em layout de cards
- [ ] Formulário modal para criar/editar matéria
- [ ] Ação de deletar com confirmação
- [ ] Design responsivo e loading states
- [ ] Integração completa com API

### 🔧 Campos da Matéria
```javascript
{
  id: "uuid",
  nome: "string (obrigatório)",
  descricao: "string (opcional)",
  cor: "string (hex color)",
  metaHorasSemanais: "number (opcional)",
  anotacoes: "text (opcional)",
  criadoEm: "datetime",
  atualizadoEm: "datetime"
}
```

### 📱 Componentes Frontend
- [ ] `SubjectList.jsx` - Lista de matérias
- [ ] `SubjectCard.jsx` - Card individual
- [ ] `SubjectForm.jsx` - Formulário create/edit
- [ ] `SubjectModal.jsx` - Modal para formulários

**Estimativa:** 5 pontos  
**Assignee:** @[membro-1]  
**Labels:** `funcionalidade`, `crud`, `full-stack`, `sprint-1`

---

## Issue #2: Sistema de Cronômetro e Sessões (Full-Stack)

**Título:** [FUNCIONALIDADE 2] Cronômetro de estudos com controle de sessões

**Descrição:**
### 📋 Objetivo
Implementar sistema completo de cronômetro para controlar sessões de estudo (frontend + backend).

### ✅ Critérios de Aceitação
**Backend:**
- [ ] Modelo Session no Prisma relacionado com Subject
- [ ] API para controle de sessão:
  - `POST /api/sessions/start` - Iniciar sessão
  - `PUT /api/sessions/:id/pause` - Pausar sessão
  - `PUT /api/sessions/:id/resume` - Retomar sessão
  - `PUT /api/sessions/:id/finish` - Finalizar sessão
  - `GET /api/sessions` - Listar sessões (com filtros)
- [ ] Lógica: apenas 1 sessão ativa por vez
- [ ] Cálculo automático de duração

**Frontend:**
- [ ] Componente Timer com display visual atrativo
- [ ] Seleção de matéria antes de iniciar
- [ ] Botões de controle: Play, Pause, Stop
- [ ] Indicador visual do status (ativo, pausado, parado)
- [ ] Histórico de sessões do dia
- [ ] Persistência do estado do timer

### 🔧 Modelo de Sessão
```javascript
{
  id: "uuid",
  subjectId: "uuid (FK)",
  iniciadaEm: "datetime",
  finalizadaEm: "datetime (nullable)",
  duracaoSegundos: "number",
  pausas: "json[]",
  notasSessao: "text (opcional)",
  status: "enum (ativa, pausada, finalizada)"
}
```

### 📱 Componentes Frontend
- [ ] `Timer.jsx` - Cronômetro principal
- [ ] `TimerControls.jsx` - Botões de controle
- [ ] `SubjectSelector.jsx` - Seleção de matéria
- [ ] `SessionHistory.jsx` - Histórico lateral

**Estimativa:** 5 pontos  
**Assignee:** @[membro-2]  
**Labels:** `funcionalidade`, `timer`, `full-stack`, `sprint-1`

---

## Issue #3: Mentor Socrático com IA (Full-Stack)

**Título:** [FUNCIONALIDADE 3] Sistema de diálogo socrático com IA

**Descrição:**
### 📋 Objetivo
Implementar mentor socrático usando IA para auxiliar nos estudos com diferentes personas (frontend + backend).

### ✅ Critérios de Aceitação
**Backend:**
- [ ] Integração com Google Gemini AI API
- [ ] Sistema de 3 personas: Leigo, Criança, Especialista
- [ ] API para diálogo:
  - `POST /api/dialog/start` - Iniciar conversa para uma matéria
  - `POST /api/dialog/message` - Enviar mensagem e receber resposta
  - `GET /api/dialog/history/:subjectId` - Histórico de conversas
  - `POST /api/dialog/persona` - Trocar persona durante conversa
- [ ] Modelo Conversation no Prisma
- [ ] Persistência de histórico por matéria

**Frontend:**
- [ ] Interface de chat tipo WhatsApp/Discord
- [ ] Seletor de persona com ícones visuais
- [ ] Histórico de conversas persistente por matéria
- [ ] Indicador visual da persona ativa
- [ ] Loading indicator durante resposta da IA
- [ ] Formatação de markdown nas respostas

### 🔧 Modelo de Conversa
```javascript
{
  id: "uuid",
  subjectId: "uuid (FK)",
  persona: "enum (leigo, crianca, especialista)",
  mensagens: "json[]", // histórico completo
  iniciadaEm: "datetime",
  ultimaInteracao: "datetime"
}
```

### 🎯 Personas
- [ ] **Leigo**: Explicações simples, analogias do dia a dia
- [ ] **Criança**: Linguagem muito simples, exemplos lúdicos
- [ ] **Especialista**: Linguagem técnica, detalhes avançados

### 📱 Componentes Frontend
- [ ] `ChatContainer.jsx` - Container principal do chat
- [ ] `MessageList.jsx` - Lista de mensagens
- [ ] `MessageBubble.jsx` - Balão individual
- [ ] `PersonaSelector.jsx` - Seletor de personas
- [ ] `ChatInput.jsx` - Input para mensagens

**Estimativa:** 6 pontos  
**Assignee:** @[membro-3]  
**Labels:** `funcionalidade`, `ai`, `dialog`, `full-stack`, `sprint-1`

---

## Issue #4: Dashboard e Reconhecimento de Voz (Full-Stack)

**Título:** [FUNCIONALIDADE 4] Dashboard de estatísticas + Web Speech API

**Descrição:**
### 📋 Objetivo
Implementar dashboard com estatísticas de estudo e reconhecimento de voz para o chat (frontend + backend).

### ✅ Critérios de Aceitação
**Backend:**
- [ ] API para estatísticas:
  - `GET /api/stats/subjects` - Tempo total por matéria
  - `GET /api/stats/daily` - Estatísticas diárias
  - `GET /api/stats/weekly` - Estatísticas semanais
  - `GET /api/stats/sessions` - Análise de sessões
- [ ] Cálculos de métricas: tempo total, média diária, distribuição
- [ ] Agregação de dados para gráficos

**Frontend:**
- [ ] Dashboard com gráficos simples (Chart.js ou similar)
- [ ] Gráfico de distribuição de tempo por matéria
- [ ] Gráfico de evolução semanal
- [ ] Métricas principais em cards
- [ ] Reconhecimento de voz no chat:
  - Botão de microfone no chat
  - Speech-to-Text usando Web Speech API
  - Text-to-Speech para respostas da IA
  - Indicador visual quando gravando

### 📊 Tipos de Gráficos
- [ ] Pizza: distribuição de tempo por matéria
- [ ] Linha: evolução do tempo de estudo
- [ ] Barras: comparação semanal
- [ ] Cards: métricas principais

### 🎤 Web Speech API
- [ ] Hook customizado `useSpeechRecognition`
- [ ] Hook customizado `useTextToSpeech`
- [ ] Detecção de suporte do browser
- [ ] Controle de permissões de microfone
- [ ] Feedback visual durante gravação

### 📱 Componentes Frontend
- [ ] `Dashboard.jsx` - Container principal
- [ ] `StatsCards.jsx` - Cards de métricas
- [ ] `TimeChart.jsx` - Gráfico de tempo
- [ ] `DistributionChart.jsx` - Gráfico de distribuição
- [ ] `VoiceButton.jsx` - Botão de voz para chat
- [ ] `VoiceIndicator.jsx` - Indicador de gravação

**Estimativa:** 6 pontos  
**Assignee:** @[membro-4]  
**Labels:** `funcionalidade`, `dashboard`, `voice`, `full-stack`, `sprint-1`

---

## Issue #5: Setup Inicial e Infraestrutura

**Título:** [SETUP] Configuração inicial do projeto StudyFlow

**Descrição:**
### 📋 Objetivo
Configurar estrutura básica do projeto para que toda a equipe possa trabalhar em paralelo.

### ✅ Critérios de Aceitação
- [ ] Estrutura de pastas frontend/backend criada
- [ ] Package.json configurado com scripts de desenvolvimento
- [ ] Dependências principais instaladas (React, Express, Prisma)
- [ ] ESLint e Prettier configurados
- [ ] Scripts de dev funcionando (`npm run dev`)
- [ ] .gitignore configurado
- [ ] README.md atualizado com instruções
- [ ] Configuração do banco de dados (Prisma + SQLite)
- [ ] Middleware básico (CORS, JSON parser)

### 🔧 Estrutura de Pastas
```
studyflow/
├── frontend/          # React app
├── backend/           # Express API
├── docs/             # Documentação
├── package.json      # Scripts root
└── README.md
```

**Estimativa:** 2 pontos  
**Assignee:** @[todos-colaboram]  
**Labels:** `setup`, `infrastructure`, `sprint-1`

---

## Issue #6: Diagramas UML

**Título:** [DOC] Diagramas UML do sistema

**Descrição:**
### 📋 Objetivo
Criar dois diagramas UML distintos documentando partes importantes do sistema.

### ✅ Critérios de Aceitação
- [ ] **Diagrama de Classes**: Modelos de dados (Subject, Session, Conversation)
- [ ] **Diagrama de Sequência**: Fluxo do diálogo socrático com IA
- [ ] Diagramas criados usando Mermaid (suportado pelo GitHub)
- [ ] Documentação clara e legível
- [ ] Diagramas incluídos em issue específica

### 🔧 Sugestões de Diagramas
1. **Diagrama de Classes**: Entidades principais e relacionamentos
2. **Diagrama de Sequência**: Interação usuário → frontend → backend → IA

**Estimativa:** 2 pontos  
**Assignee:** @[membro-designado]  
**Labels:** `documentation`, `uml`, `sprint-1`

---

## Backlog do Produto (10+ histórias)

### Epic 1: Funcionalidades Principais (Sprint 1)
1. ✅ **Gerenciamento de Matérias** - CRUD completo
2. ✅ **Cronômetro de Estudos** - Sessões com timer
3. ✅ **Mentor Socrático** - IA com personas
4. ✅ **Dashboard + Voz** - Stats e Web Speech API

### Epic 2: Melhorias e Expansões (Backlog Futuro)
5. **Sistema de Metas** - Definir e acompanhar metas de estudo
6. **Notificações** - Lembretes e alertas de estudo
7. **Modo Pomodoro** - Técnica pomodoro integrada
8. **Exportar Dados** - Relatórios em PDF/CSV
9. **Temas e Personalização** - Dark mode, cores customizadas
10. **Integração com Calendário** - Sincronizar com Google Calendar
11. **Modo Offline** - Funcionalidades básicas sem internet
12. **Gamificação** - Pontos, badges, streaks
13. **Compartilhamento** - Compartilhar estatísticas
14. **Mobile App** - PWA ou app nativo

---

## Labels Sugeridas para o Projeto

Adicione essas labels no repositório em **Settings > Labels**:

### Por Tipo de Trabalho
- `funcionalidade` - Funcionalidades principais do MVP
- `setup` - Configuração e infraestrutura
- `documentation` - Documentação e diagramas
- `full-stack` - Issues que envolvem front + back

### Por Tecnologia
- `frontend` - Trabalho de interface
- `backend` - Trabalho de API/servidor
- `ai` - Integração com IA
- `voice` - Web Speech API
- `dashboard` - Gráficos e estatísticas

### Por Status
- `sprint-1` - Sprint atual
- `ready` - Pronta para desenvolvimento
- `in-progress` - Em desenvolvimento
- `review` - Em code review
- `done` - Concluída

### Por Prioridade
- `high` - Alta prioridade (MVP)
- `medium` - Média prioridade
- `low` - Baixa prioridade (futuro)

---

## Milestone: Sprint 1 - MVP StudyFlow

**Data:** [Definir data de entrega - sugestão: 2 semanas]

**Objetivo:** Entregar MVP funcional com as 4 funcionalidades principais

**Issues Incluídas:**
- Issue #1: CRUD de Matérias
- Issue #2: Sistema de Cronômetro
- Issue #3: Mentor Socrático com IA
- Issue #4: Dashboard + Reconhecimento de Voz
- Issue #5: Setup Inicial
- Issue #6: Diagramas UML

**Definition of Done:**
- [ ] Todas as funcionalidades implementadas e testadas
- [ ] Frontend e backend integrados
- [ ] Diagramas UML documentados
- [ ] README atualizado com instruções
- [ ] Demo funcional preparada para apresentação