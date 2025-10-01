# Estrutura de Pastas do Projeto

studyflow/
├── frontend/                     # Aplicação React
│   ├── public/
│   │   ├── index.html
│   │   └── favicon.ico
│   ├── src/
│   │   ├── components/           # Componentes reutilizáveis
│   │   │   ├── common/
│   │   │   │   ├── Button/
│   │   │   │   ├── Modal/
│   │   │   │   └── Loading/
│   │   │   ├── Subject/
│   │   │   │   ├── SubjectCard.jsx
│   │   │   │   ├── SubjectForm.jsx
│   │   │   │   └── SubjectList.jsx
│   │   │   ├── Timer/
│   │   │   │   ├── Timer.jsx
│   │   │   │   ├── SessionHistory.jsx
│   │   │   │   └── TimerControls.jsx
│   │   │   └── Dashboard/
│   │   │       ├── StatsCard.jsx
│   │   │       ├── HoursChart.jsx
│   │   │       └── ProgressChart.jsx
│   │   ├── pages/                # Páginas principais
│   │   │   ├── Home.jsx
│   │   │   ├── Subjects.jsx
│   │   │   ├── Timer.jsx
│   │   │   └── Dashboard.jsx
│   │   ├── hooks/                # Custom hooks
│   │   │   ├── useTimer.js
│   │   │   ├── useSubjects.js
│   │   │   └── useStats.js
│   │   ├── services/             # APIs e serviços
│   │   │   ├── api.js
│   │   │   ├── subjectService.js
│   │   │   ├── sessionService.js
│   │   │   └── statsService.js
│   │   ├── utils/                # Utilitários
│   │   │   ├── formatTime.js
│   │   │   ├── constants.js
│   │   │   └── helpers.js
│   │   ├── styles/               # Estilos globais
│   │   │   ├── globals.css
│   │   │   ├── variables.css
│   │   │   └── components.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   ├── vite.config.js
│   └── .eslintrc.js
├── backend/                      # API Express
│   ├── src/
│   │   ├── routes/               # Rotas da API
│   │   │   ├── subjects.js
│   │   │   ├── sessions.js
│   │   │   ├── stats.js
│   │   │   └── index.js
│   │   ├── controllers/          # Controladores
│   │   │   ├── subjectController.js
│   │   │   ├── sessionController.js
│   │   │   └── statsController.js
│   │   ├── models/               # Modelos Prisma
│   │   │   └── schema.prisma
│   │   ├── middleware/           # Middlewares
│   │   │   ├── auth.js
│   │   │   ├── validation.js
│   │   │   └── errorHandler.js
│   │   ├── utils/                # Utilitários backend
│   │   │   ├── database.js
│   │   │   └── helpers.js
│   │   ├── config/               # Configurações
│   │   │   ├── database.js
│   │   │   └── env.js
│   │   └── app.js                # Configuração Express
│   ├── tests/                    # Testes
│   │   ├── subjects.test.js
│   │   ├── sessions.test.js
│   │   └── stats.test.js
│   ├── package.json
│   ├── .env.example
│   └── .eslintrc.js
├── docs/                         # Documentação
│   ├── api/
│   │   ├── subjects.md
│   │   ├── sessions.md
│   │   └── stats.md
│   ├── uml/
│   │   ├── class-diagram.md
│   │   └── sequence-diagram.md
│   └── setup.md
├── .github/                      # GitHub workflows
│   ├── workflows/
│   │   ├── ci.yml
│   │   └── deploy.yml
│   └── ISSUE_TEMPLATE/
│       ├── bug_report.md
│       └── feature_request.md
├── .gitignore
├── README.md
├── BACKLOG.md
├── package.json                  # Scripts principais
└── LICENSE
