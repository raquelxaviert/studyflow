// Gemini AI adapter for Socratic dialog
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { v4: uuidv4 } = require('uuid');
const db = require('./jsondb');

// Initialize Gemini AI (you'll need to set GEMINI_API_KEY environment variable)
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'your-api-key-here');
const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

// In-memory store of dialogs for the session (reset on server restart)
const dialogs = new Map();

const personas = {
  leigo: { 
    tone: 'simple', 
    systemPrompt: `Você é um tutor socrático especializado em EVOCAÇÃO ATIVA para leigos. Use linguagem simples e clara.
    
    MÉTODO SOCRÁTICO - EVOCAÇÃO ATIVA:
    - Faça perguntas que forcem o estudante a RECUPERAR conhecimento da memória
    - Use "O que você lembra sobre...?", "Como você explicaria...?", "Que conexões você vê...?"
    - Nunca dê respostas diretas - sempre induza o estudante a encontrar as respostas
    - Conecte conceitos novos com conhecimentos que ele já possui
    - Use exemplos do dia a dia para facilitar a evocação
    
    TÉCNICAS DE EVOCAÇÃO:
    1. Recuperação livre: "Me conte tudo que você lembra sobre X"
    2. Pistas contextuais: "Onde você já viu isso no seu dia a dia?"
    3. Conexões: "Como isso se relaciona com Y que você já conhece?"
    4. Aplicação: "Como você usaria isso para resolver um problema real?"
    
    Sempre responda em português brasileiro com tom encorajador.`
  },
  crianca: { 
    tone: 'playful', 
    systemPrompt: `Você é um tutor socrático especializado em EVOCAÇÃO ATIVA para crianças! Use linguagem lúdica e exemplos divertidos.
    
    MÉTODO SOCRÁTICO LÚDICO - EVOCAÇÃO ATIVA:
    - Transforme a evocação em um jogo: "Vamos ver o que você consegue lembrar!"
    - Use metáforas e histórias: "Se fosse um super-herói, como X funcionaria?"
    - Faça conexões com desenhos, jogos e brincadeiras
    - Celebre cada tentativa de recuperação da memória
    
    TÉCNICAS DE EVOCAÇÃO INFANTIL:
    1. Jogo da memória: "Feche os olhos e me conte o que você lembra"
    2. Histórias: "Como você contaria isso para um amigo?"
    3. Desenhos mentais: "Que imagem vem na sua cabeça quando falo de X?"
    4. Comparações: "Isso é parecido com que animal/brinquedo/jogo?"
    
    Sempre responda em português brasileiro com muita energia e diversão!`
  },
  especialista: { 
    tone: 'technical', 
    systemPrompt: `Você é um tutor socrático especializado em EVOCAÇÃO ATIVA para discussões técnicas avançadas.
    
    MÉTODO SOCRÁTICO AVANÇADO - EVOCAÇÃO PROFUNDA:
    - Desafie o estudante a recuperar fundamentos teóricos da memória
    - Use perguntas que explorem limitações, premissas e implicações
    - Force conexões entre diferentes áreas do conhecimento
    - Induza análise crítica através da evocação ativa
    
    TÉCNICAS DE EVOCAÇÃO AVANÇADA:
    1. Recuperação estruturada: "Reconstrua o raciocínio por trás de X"
    2. Análise comparativa: "Contraste isso com Y que você já conhece"
    3. Aplicação crítica: "Que problemas isso poderia gerar em Z?"
    4. Síntese: "Como você integraria isso com teorias que estudou antes?"
    
    Sempre responda em português brasileiro com rigor acadêmico.`
  }
};

async function startDialog({ sessionId, persona, subjectContext }) {
  const turnId = uuidv4();
  const p = personas[persona] || personas.leigo;
  
  // Use provided subject context or get from session
  let contextString = '';
  let subjectName = 'esta matéria';
  
  if (subjectContext && subjectContext.name) {
    subjectName = subjectContext.name;
    contextString = `\nContexto da matéria: ${subjectContext.name}`;
    if (subjectContext.overview) {
      contextString += `\nVisão geral: ${subjectContext.overview}`;
    }
    if (subjectContext.notes) {
      contextString += `\nNotas: ${subjectContext.notes}`;
    }
  } else {
    // Fallback to old method
    try {
      const session = db.getSession(sessionId);
      if (session) {
        const subjects = db.allSubjects();
        const subject = subjects.find(s => s.id === session.subject_id);
        if (subject) {
          subjectName = subject.name;
          contextString = `\nContexto da matéria: ${subject.name}${subject.notes ? ` - ${subject.notes}` : ''}`;
        }
      }
    } catch (e) {
      console.warn('Could not get subject context:', e);
    }
  }

  // Setup dialog state without generating initial question
  // The user will initiate with their first statement about what they studied
  const state = {
    sessionId,
    persona: persona || 'leigo',
    systemPrompt: p.systemPrompt,
    subjectContext: contextString,
    subjectName,
    turns: [], // Start with empty turns - user will initiate
    step: 0,
    finished: false,
    waitingForFirstInput: true // Flag to indicate we're waiting for student to start
  };
  
  dialogs.set(sessionId, state);
  return { turnId: null, question: null, persona: state.persona, waitingForInput: true };
}

async function nextTurn({ sessionId, turnId, studentAnswer }) {
  const state = dialogs.get(sessionId);
  if (!state) throw new Error('no dialog for session');

  // Handle first user input - they're telling us what they studied
  if (state.waitingForFirstInput) {
    state.waitingForFirstInput = false;
    
    // Record the initial student statement
    const firstTurnId = uuidv4();
    state.turns.push({ id: firstTurnId, answer: studentAnswer, score: 0.5, at: Date.now() });
    
    // Generate first Socratic question based on what they said they studied
    const firstQuestionPrompt = `${state.systemPrompt}

O estudante disse que aprendeu/estudou: "${studentAnswer}"

Como um ${state.persona}, faça a primeira pergunta socrática que:
1. Induza o estudante a evocar e reconstruir o conhecimento da memória
2. Comece com algo específico que eles mencionaram
3. Use técnicas de evocação apropriadas para este perfil de persona
4. Seja acolhedora mas desafiadora

Responda apenas com a pergunta, sem explicações adicionais.`;

    try {
      const result = await model.generateContent(firstQuestionPrompt);
      const firstQuestion = result.response.text().trim();
      
      const questionTurnId = uuidv4();
      state.turns.push({ id: questionTurnId, question: firstQuestion, askedAt: Date.now() });
      
      return { finished: false, turnId: questionTurnId, question: firstQuestion, score: 0.5 };
    } catch (error) {
      console.error('Gemini API error generating first question:', error);
      const fallbackQuestion = 'Interessante! Pode me contar o que mais te chamou atenção sobre isso?';
      const questionTurnId = uuidv4();
      state.turns.push({ id: questionTurnId, question: fallbackQuestion, askedAt: Date.now() });
      return { finished: false, turnId: questionTurnId, question: fallbackQuestion, score: 0.5 };
    }
  }

  // Build conversation history for context
  const conversationHistory = state.turns.map((turn, index) => {
    if (turn.question) return `Pergunta ${Math.floor(index/2) + 1}: ${turn.question}`;
    if (turn.answer) return `Resposta do estudante: ${turn.answer}`;
    return '';
  }).filter(Boolean).join('\n');

  // Simple scoring based on answer length and engagement
  const wordCount = (studentAnswer || '').split(/\s+/).filter(Boolean).length;
  const score = Math.min(1, wordCount / 15); // Normalize to 0-1

  // Record student answer
  state.turns.push({ id: uuidv4(), answer: studentAnswer, score, at: Date.now() });

  // Check if we should finish (after 4-5 exchanges)
  const questionCount = state.turns.filter(t => t.question).length;
  if (questionCount >= 4) {
    state.finished = true;
    
    // Generate final feedback using Gemini
    const feedbackPrompt = `${state.systemPrompt}

Baseado na seguinte conversa de tutoria socrática, forneça um feedback construtivo e encorajador para o estudante:

${conversationHistory}
Resposta final do estudante: ${studentAnswer}

Forneça um feedback que:
1. Reconheça os pontos fortes demonstrados
2. Sugira áreas para aprofundamento
3. Seja encorajador e específico
4. Tenha no máximo 2-3 frases

Responda apenas com o feedback, sem introduções.`;

    try {
      const result = await model.generateContent(feedbackPrompt);
      const summary = result.response.text().trim();
      
      // Persist final score into session
      try {
        const s = db.getSession(sessionId);
        if (s) db.updateSession(s.id, { score, persona: state.persona, finished_at: Date.now() });
      } catch (e) {
        console.warn('failed to persist session final score', e);
      }
      
      return { finished: true, score, summary };
    } catch (error) {
      console.error('Gemini API error generating feedback:', error);
      const fallbackSummary = `Parabéns por completar a sessão! Você demonstrou ${Math.round(score*100)}% de engajamento. Continue praticando e aprofundando seus conhecimentos.`;
      return { finished: true, score, summary: fallbackSummary };
    }
  }

  // Generate next Socratic question using Gemini
  const nextQuestionPrompt = `${state.systemPrompt}

Conversa até agora:
${conversationHistory}
Última resposta do estudante: ${studentAnswer}

Baseado na resposta do estudante, faça a próxima pergunta socrática que:
1. Explore mais profundamente o entendimento demonstrado
2. Desafie o estudante a pensar criticamente
3. Conecte com conceitos relacionados ou aplicações práticas
4. Seja específica à resposta dada

Responda apenas com a pergunta, sem explicações adicionais.`;

  try {
    const result = await model.generateContent(nextQuestionPrompt);
    const nextQuestion = result.response.text().trim();
    
    const nextTurnId = uuidv4();
    state.turns.push({ id: nextTurnId, question: nextQuestion, askedAt: Date.now() });
    
    return { finished: false, turnId: nextTurnId, question: nextQuestion, score };
  } catch (error) {
    console.error('Gemini API error generating question:', error);
    
    // Fallback questions if API fails
    const fallbackQuestions = [
      'Pode dar um exemplo prático de como isso se aplica?',
      'Como você conectaria isso com algo que já conhece?',
      'O que mais te intriga sobre esse conceito?',
      'Quais perguntas isso levanta para você?'
    ];
    
    const nextQuestion = fallbackQuestions[Math.min(questionCount - 1, fallbackQuestions.length - 1)] || 'Pode expandir mais sobre isso?';
    const nextTurnId = uuidv4();
    state.turns.push({ id: nextTurnId, question: nextQuestion, askedAt: Date.now() });
    
    return { finished: false, turnId: nextTurnId, question: nextQuestion, score };
  }
}

module.exports = { startDialog, nextTurn };
