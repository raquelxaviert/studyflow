const fs = require('fs');
const path = require('path');
const dbFile = path.join(__dirname, '..', 'data.json');

function init() {
  if (!fs.existsSync(dbFile)) {
  const seed = { subjects: [], sessions: [] };
    fs.writeFileSync(dbFile, JSON.stringify(seed, null, 2));
  }
}

function read() { init(); return JSON.parse(fs.readFileSync(dbFile)); }
function write(obj) { fs.writeFileSync(dbFile, JSON.stringify(obj, null, 2)); }

module.exports = {
  allSubjects() { return read().subjects; },
  addSubject(s) { const db = read(); // ensure defaults
    s.notes = s.notes || '';
    s.meta = s.meta || { tables: [], grades: {} };
    s.memory = s.memory || [];
    db.subjects.push(s); write(db); },
  updateSubject(id, patch) { const db = read(); const i = db.subjects.findIndex(x=>x.id===id); if(i>=0) {
      // merge safely
      db.subjects[i] = Object.assign(db.subjects[i], patch);
      db.subjects[i].meta = db.subjects[i].meta || { tables: [], grades: {} };
      db.subjects[i].memory = db.subjects[i].memory || [];
    } write(db); },
  deleteSubject(id) { const db = read(); db.subjects = db.subjects.filter(x=>x.id!==id); write(db); },
  addSession(s) { const db = read(); db.sessions.push(s); write(db); },
  updateSession(id, patch) { const db = read(); const i = db.sessions.findIndex(x=>x.id===id); if(i>=0) db.sessions[i]=Object.assign(db.sessions[i], patch); write(db); },
  sessionsForSubject(subId){ return read().sessions.filter(s=>s.subject_id===subId); },
  allSessions(){ return read().sessions; }
  ,
  // New helpers for memory + session lookup
  getSession(id){ return read().sessions.find(s=>s.id===id); },
  appendSubjectMemory(subjectId, entry){ const db = read(); const i = db.subjects.findIndex(s=>s.id===subjectId); if(i<0) return; db.subjects[i].memory = db.subjects[i].memory || []; db.subjects[i].memory.push(entry); write(db); },
  getSubjectMemory(subjectId){ const s = read().subjects.find(s=>s.id===subjectId); return s? (s.memory || []) : []; }
};
