require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const db = require('./jsondb');
const dialog = require('./dialog_adapter');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(cors());
app.use(express.json());

// Serve frontend static (prefer web folder with our working files)
const webRoot = path.join(__dirname, '..', 'web');
app.use(express.static(webRoot));

// Subjects CRUD
app.get('/subjects', (req, res) => {
  const rows = db.allSubjects().sort((a,b)=>a.name.localeCompare(b.name));
  res.json(rows);
});

app.post('/subjects', (req, res) => {
  const { name, notes, overview, meta } = req.body;
  const id = uuidv4();
  db.addSubject({ id, name, notes: notes || '', overview: overview || '', meta: meta || {} });
  res.status(201).json({ id, name, notes: notes || '', overview: overview || '', meta: meta || {} });
});

app.put('/subjects/:id', (req, res) => {
  const { id } = req.params;
  const { name, notes, overview, meta } = req.body;
  db.updateSubject(id, { name, notes: notes || '', overview: overview || '', meta: meta || {} });
  res.json({ id, name, notes: notes || '', overview: overview || '', meta: meta || {} });
});

app.delete('/subjects/:id', (req, res) => {
  const { id } = req.params;
  db.deleteSubject(id);
  res.status(204).end();
});

// Sessions: start/finish/list
app.get('/sessions', (req, res) => {
  const sessions = db.allSessions().sort((a,b) => (b.started_at || 0) - (a.started_at || 0)); // Most recent first
  res.json(sessions);
});

app.post('/sessions', (req, res) => {
  const { subjectId, startedAt } = req.body;
  const id = uuidv4();
  db.addSession({ id, subject_id: subjectId, started_at: startedAt || Date.now(), finished_at: null, persona: null, score: null });
  res.status(201).json({ id, subjectId });
});

app.post('/sessions/:id/finish', (req, res) => {
  const { id } = req.params;
  const { finishedAt, persona, score, confidence } = req.body;
  db.updateSession(id, { 
    finished_at: finishedAt || Date.now(), 
    persona: persona || null, 
    score: typeof score==='number'?score:null,
    confidence: typeof confidence==='number'?confidence:null
  });
  res.json({ id });
});

// Dialog endpoints (start / next)
app.post('/dialog/start', async (req, res) => {
  const { sessionId, persona, subjectContext } = req.body;
  try {
    const start = await dialog.startDialog({ sessionId, persona, subjectContext });
    // store initial question into subject memory (non-blocking)
    try{
      const session = db.getSession(sessionId);
      if(session) db.appendSubjectMemory(session.subject_id, { type: 'question', text: start.question, at: Date.now(), persona: start.persona, turnId: start.turnId });
    }catch(e){console.warn('memory append failed', e)}
    res.json(start);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'dialog start failed' });
  }
});

app.post('/dialog/next', async (req, res) => {
  const { sessionId, turnId, studentAnswer } = req.body;
  try {
    const next = await dialog.nextTurn({ sessionId, turnId, studentAnswer });
    // persist turn into subject memory
    try{
      const session = db.getSession(sessionId);
      if(session){
        db.appendSubjectMemory(session.subject_id, { type: 'answer', text: studentAnswer, at: Date.now(), turnId });
        if(next.question) db.appendSubjectMemory(session.subject_id, { type: 'question', text: next.question, at: Date.now(), persona: session.persona || null, turnId: next.turnId || null });
        if(next.finished){ db.appendSubjectMemory(session.subject_id, { type: 'summary', text: next.summary || '', at: Date.now(), score: next.score }); }
      }
    }catch(e){console.warn('memory append failed', e)}
    res.json(next);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'dialog next failed' });
  }
});

// Subject memory endpoints
app.get('/subjects/:id/memory', (req,res)=>{
  const { id } = req.params;
  const mem = db.getSubjectMemory(id);
  res.json(mem);
});

app.post('/subjects/:id/memory', (req,res)=>{
  const { id } = req.params;
  const entry = req.body;
  db.appendSubjectMemory(id, Object.assign({ at: Date.now() }, entry));
  res.status(201).json({ ok:true });
});

// Stats
app.get('/stats', (req, res) => {
  const sessions = db.allSessions();
  const subjects = db.allSubjects();
  const hours = subjects.map(sub => {
    const s = sessions.filter(ss => ss.subject_id === sub.id && ss.finished_at);
    const totalMs = s.reduce((acc, cur) => acc + (cur.finished_at - cur.started_at), 0);
    return { subject_id: sub.id, name: sub.name, hours: totalMs/3600000 };
  });
  const byPersona = {};
  sessions.filter(s=>s.score!=null).forEach(s=>{ byPersona[s.persona] = byPersona[s.persona] || { sum:0,count:0 }; byPersona[s.persona].sum+=s.score; byPersona[s.persona].count++; });
  const accuracy = Object.entries(byPersona).map(([persona, v])=>({ persona, avg_score: v.sum/v.count, sessions: v.count }));
  res.json({ hours, accuracy });
});

// ElevenLabs configuration endpoint
app.get('/elevenlabs-config', (req, res) => {
  res.json({ 
    apiKey: process.env.ELEVENLABS_API_KEY || '',
    hasKey: !!process.env.ELEVENLABS_API_KEY 
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Estudaí server running on http://localhost:${PORT}`));

// SPA fallback to index.html for client-side routing (keep after API routes)
app.get('*', (req, res) => {
  // only serve index for GET requests that accept html
  if (req.method === 'GET' && req.headers.accept && req.headers.accept.indexOf('text/html') !== -1) {
    res.sendFile(path.join(webRoot, 'index.html'));
  } else {
    res.status(404).end();
  }
});
