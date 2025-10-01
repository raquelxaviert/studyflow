# StudyFlow - Sistema de Organização de Estudos

## 🎯 Objetivos e Principais Features

O StudyFlow é uma plataforma web para organização e acompanhamento de estudos que oferece:

- **Gestão de Matérias**: CRUD completo para disciplinas com notas e informações detalhadas
- **Cronômetro de Estudos**: Timer integrado para registrar tempo dedicado por matéria  
- **Dashboard Visual**: Gráficos comparativos de horas estudadas e produtividade
- **Sistema de Sessões**: Histórico completo de sessões de estudo por disciplina
- **Interface Intuitiva**: Design moderno e responsivo focado na usabilidade

O objetivo é criar um MVP funcional que resolva o problema real de organização acadêmica dos estudantes.

## 👥 Membros da Equipe e Papéis

| Nome | GitHub | Papel | Responsabilidades |
|------|--------|-------|-------------------|
| [Nome 1] | [@username1] | **Backend Developer** | APIs REST, banco de dados, arquitetura do servidor |
| [Nome 2] | [@username2] | **Frontend Developer** | Interface React, componentes, gerenciamento de estado |
| [Nome 3] | [@username3] | **Full-Stack Developer** | Integração front/back, deploy, configuração |
| [Nome 4] | [@username4] | **UX/Frontend Developer** | Design, responsividade, experiência do usuário |

## 🛠️ Pilha de Tecnologias

### Frontend
- **React 18**: Biblioteca principal para interface
- **Vite**: Build tool e dev server
- **React Router**: Navegação entre páginas
- **Axios**: Cliente HTTP para APIs
- **Chart.js**: Visualização de dados/gráficos
- **CSS Modules**: Estilização modular

### Backend  
- **Node.js + Express**: Servidor e APIs REST
- **Prisma**: ORM para banco de dados
- **SQLite**: Banco local para desenvolvimento
- **PostgreSQL**: Banco para produção
- **JWT**: Autenticação de usuários
- **CORS**: Política de origem cruzada

### Ferramentas
- **TypeScript**: Tipagem estática
- **ESLint + Prettier**: Qualidade de código
- **Jest**: Testes unitários
- **GitHub Projects**: Gerenciamento de backlog

## 🏗️ Estrutura do Projeto

```
studyflow/
├── frontend/          # Aplicação React
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   └── utils/
│   └── package.json
├── backend/           # API Express
│   ├── src/
│   │   ├── routes/
│   │   ├── models/
│   │   ├── controllers/
│   │   └── middleware/
│   └── package.json
├── docs/             # Documentação e diagramas
└── README.md
```

## 🚀 Como Executar

### Pré-requisitos
- Node.js 18+
- npm ou yarn
- Git

### Backend
```bash
cd backend
npm install
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## 📋 Backlog do Produto

Ver [GitHub Projects](../../projects) para backlog completo organizado em épicos.

## 🤝 Workflow de Desenvolvimento

1. **Criar branch** a partir de `main` para cada feature
2. **Commits descritivos** seguindo padrão: `feat: adiciona cronômetro de estudos`
3. **Pull Request** com descrição detalhada e review obrigatório
4. **Merge** apenas após aprovação de pelo menos 1 membro

## 📊 Sprint Atual

**Sprint 1** (Semanas 1-2): Fundação do Sistema
- [ ] Setup inicial do projeto
- [ ] CRUD de matérias (API + Frontend)
- [ ] Sistema básico de cronômetro
- [ ] Interface de dashboard inicial

Ver [Issues](../../issues) para detalhamento das tarefas.
