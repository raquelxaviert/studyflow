# Estudaí - Tutor Socrático com IA

Sistema de estudos que combina organização de matérias com sessões de diálogo socrático alimentadas por IA (Google Gemini).

## 🚀 Funcionalidades

- **Gestão de Matérias**: Crie e organize suas disciplinas com notas e distribuição de pontos
- **Sessões de Estudo**: Timer automático e histórico de tempo estudado
- **Diálogo Socrático**: Conversas inteligentes com IA que fazem perguntas para aprofundar seu aprendizado
- **Reconhecimento de Voz**: Interface STT/TTS para interação natural
- **Diferentes Personas**: Adapte o nível de complexidade (Leigo, Criança, Especialista)
- **Memória Persistente**: Histórico de conversas e progresso por matéria

## 📋 Pré-requisitos

- Node.js (versão 16+)
- Chave de API do Google Gemini (gratuita)

## ⚙️ Configuração

### 1. Instalar dependências
```bash
npm install
```

### 2. Configurar API do Gemini
1. Acesse [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Crie uma conta gratuita se necessário
3. Gere uma nova API Key
4. Copie a chave e edite o arquivo `.env`:

```bash
# Edite o arquivo .env
GEMINI_API_KEY=sua-chave-aqui
```

### 3. Iniciar o servidor
```bash
npm start
```

### 4. Acessar a aplicação
Abra [http://localhost:3000](http://localhost:3000) no navegador

## 🎯 Como usar

### Criando matérias
1. Digite o nome da matéria no campo "Nome da matéria"
2. Clique em "Adicionar"
3. Clique no card da matéria para adicionar detalhes como distribuição de pontos

### Iniciando uma sessão de estudo
1. Clique em "Iniciar sessão" no card de uma matéria
2. Escolha a persona desejada (Leigo/Criança/Especialista)
3. Use o botão "Ouvir" para ativar reconhecimento de voz
4. Responda às perguntas da IA
5. Finalize a sessão quando terminar

### Recursos adicionais
- **Salvar notas**: Edite e salve anotações sobre cada matéria
- **Ver memória**: Consulte o histórico de conversas por matéria
- **Tempo estudado**: Acompanhe quanto tempo dedicou a cada disciplina

## 🔧 Tecnologias

### Backend
- **Node.js + Express**: Servidor API REST
- **Google Generative AI**: Integração com Gemini para diálogos socráticos
- **JSON File DB**: Armazenamento local simples (data.json)

### Frontend
- **React (CDN)**: Interface de usuário reativa
- **Web Speech API**: Reconhecimento e síntese de voz
- **CSS moderno**: Layout responsivo e atraente

## 🧠 Como funciona o diálogo socrático

A IA usa o método socrático clássico:

1. **Pergunta inicial**: Baseada no contexto da matéria
2. **Perguntas de aprofundamento**: Geradas dinamicamente baseadas nas suas respostas
3. **Adaptação por persona**: 
   - **Leigo**: Linguagem simples e exemplos práticos
   - **Criança**: Tom lúdico e metáforas divertidas
   - **Especialista**: Discussões técnicas avançadas
4. **Feedback final**: Análise construtiva do seu progresso

## 🆘 Solução de problemas

### Erro "API key not valid"
- Verifique se a chave no arquivo `.env` está correta
- Confirme que a API do Gemini está ativada na sua conta Google

### Reconhecimento de voz não funciona
- Use Chrome ou Edge (navegadores com melhor suporte)
- Permita acesso ao microfone quando solicitado

### Servidor não inicia
- Verifique se a porta 3000 está livre: `netstat -ano | findstr :3000`
- Mate processos conflitantes: `taskkill /PID [número] /F`

## 📄 Licença

MIT License
