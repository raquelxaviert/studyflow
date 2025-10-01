# Product Backlog - StudyFlow

## 📋 Épicos e Histórias de Usuário

### Epic 1: Fundação do Sistema 🏗️

#### História 1.1: Setup Inicial do Projeto
**Como** desenvolvedor  
**Quero** configurar a estrutura básica do projeto  
**Para que** a equipe possa trabalhar em paralelo de forma organizada

**Critérios de Aceitação:**
- [ ] Repositório configurado com estrutura frontend/backend
- [ ] Dependências principais instaladas
- [ ] Scripts de desenvolvimento funcionando
- [ ] Configuração de linting e formatação
- [ ] README com instruções de setup

**Estimativa:** 2 pontos  
**Responsável:** Full-Stack Developer

---

#### História 1.2: CRUD de Matérias (Backend)
**Como** usuário  
**Quero** gerenciar minhas matérias (criar, listar, editar, deletar)  
**Para que** possa organizar meus estudos por disciplina

**Critérios de Aceitação:**
- [ ] API REST `/api/subjects` com operações CRUD
- [ ] Modelo de dados Subject com validações
- [ ] Testes unitários para endpoints
- [ ] Documentação da API

**Campos da matéria:**
- Nome (obrigatório)
- Descrição
- Cor/ícone
- Meta de horas semanais
- Anotações

**Estimativa:** 3 pontos  
**Responsável:** Backend Developer

---

#### História 1.3: Interface de Matérias (Frontend)
**Como** usuário  
**Quero** uma interface visual para gerenciar matérias  
**Para que** possa facilmente adicionar e organizar disciplinas

**Critérios de Aceitação:**
- [ ] Página de listagem de matérias em cards
- [ ] Formulário para criar/editar matéria
- [ ] Ações de deletar com confirmação
- [ ] Design responsivo
- [ ] Validação de formulários

**Estimativa:** 3 pontos  
**Responsável:** Frontend Developer

---

### Epic 2: Sistema de Estudos ⏱️

#### História 2.1: Cronômetro de Estudos (Backend)
**Como** usuário  
**Quero** registrar sessões de estudo com cronômetro  
**Para que** possa acompanhar quanto tempo dedico a cada matéria

**Critérios de Aceitação:**
- [ ] API `/api/sessions` para iniciar/pausar/finalizar sessão
- [ ] Modelo de dados Session vinculado a Subject
- [ ] Cálculo automático de duração
- [ ] Validação de sessões ativas

**Campos da sessão:**
- Matéria (FK)
- Data/hora início
- Data/hora fim
- Duração total
- Notas da sessão

**Estimativa:** 3 pontos  
**Responsável:** Backend Developer

---

#### História 2.2: Interface do Cronômetro (Frontend)
**Como** usuário  
**Quero** um cronômetro visual integrado  
**Para que** possa facilmente controlar minhas sessões de estudo

**Critérios de Aceitação:**
- [ ] Componente de cronômetro com play/pause/stop
- [ ] Seleção de matéria antes de iniciar
- [ ] Display visual do tempo decorrido
- [ ] Notificação ao finalizar sessão
- [ ] Histórico de sessões do dia

**Estimativa:** 4 pontos  
**Responsável:** UX/Frontend Developer

---

#### História 2.3: Histórico de Sessões
**Como** usuário  
**Quero** visualizar meu histórico de sessões  
**Para que** possa acompanhar meu progresso de estudos

**Critérios de Aceitação:**
- [ ] Lista de sessões com filtros (data, matéria)
- [ ] Detalhes de cada sessão
- [ ] Total de horas por período
- [ ] Exportação de dados (opcional)

**Estimativa:** 2 pontos  
**Responsável:** Frontend Developer

---

### Epic 3: Dashboard e Relatórios 📊

#### História 3.1: API de Estatísticas
**Como** sistema  
**Quero** calcular estatísticas de estudo  
**Para que** o usuário possa visualizar seu progresso

**Critérios de Aceitação:**
- [ ] Endpoint `/api/stats` com métricas agregadas
- [ ] Horas totais por matéria
- [ ] Distribuição semanal/mensal
- [ ] Comparativos entre matérias
- [ ] Cálculo de metas vs realizado

**Estimativa:** 3 pontos  
**Responsável:** Backend Developer

---

#### História 3.2: Dashboard Visual
**Como** usuário  
**Quero** ver gráficos do meu progresso  
**Para que** possa entender meus padrões de estudo

**Critérios de Aceitação:**
- [ ] Gráfico de pizza: distribuição de horas por matéria
- [ ] Gráfico de barras: evolução semanal
- [ ] Cards com métricas principais
- [ ] Filtros por período
- [ ] Design atrativo e informativo

**Estimativa:** 4 pontos  
**Responsável:** UX/Frontend Developer

---

### Epic 4: Melhorias e Polimento ✨

#### História 4.1: Sistema de Metas
**Como** usuário  
**Quero** definir metas de estudo por matéria  
**Para que** possa acompanhar se estou dedicando tempo suficiente

**Critérios de Aceitação:**
- [ ] Campo de meta semanal por matéria
- [ ] Indicador visual de progresso da meta
- [ ] Notificação quando meta é atingida
- [ ] Histórico de cumprimento de metas

**Estimativa:** 3 pontos  
**Responsável:** Full-Stack Developer

---

#### História 4.2: Anotações e Notas
**Como** usuário  
**Quero** adicionar anotações às sessões e matérias  
**Para que** possa registrar insights e observações

**Critérios de Aceitação:**
- [ ] Editor de texto simples para anotações
- [ ] Notas por matéria e por sessão
- [ ] Busca em anotações
- [ ] Tags/categorização (opcional)

**Estimativa:** 2 pontos  
**Responsável:** Frontend Developer

---

## 🏃‍♂️ Sprint Backlog (Sprint 1)

### Selecionadas para o Sprint (Total: ~13 pontos)

1. **História 1.1** - Setup Inicial (2 pts) - Full-Stack
2. **História 1.2** - CRUD Matérias Backend (3 pts) - Backend  
3. **História 1.3** - Interface Matérias (3 pts) - Frontend
4. **História 2.1** - Cronômetro Backend (3 pts) - Backend
5. **História 2.2** - Interface Cronômetro (4 pts) - UX/Frontend

### Definition of Done ✅

Para uma história ser considerada "Done":
- [ ] Código implementado e testado
- [ ] Code review aprovado por pelo menos 1 membro
- [ ] Testes unitários passando
- [ ] Documentação atualizada
- [ ] Deploy em ambiente de desenvolvimento funcionando
- [ ] Demonstração funcional preparada

---

## 📈 Estimativas e Velocity

**Pontos por Sprint:** ~12-15 pontos  
**Duração do Sprint:** 2 semanas  
**Velocity Esperada:** 6-8 pontos por desenvolvedor

## 🔄 Processo de Review

**Sprint Review:**
- Demonstração das funcionalidades implementadas
- Coleta de feedback
- Atualização do backlog

**Sprint Retrospective:**
- O que funcionou bem
- O que pode melhorar  
- Ações para próximo sprint
