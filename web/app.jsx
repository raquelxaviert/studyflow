// React app (prettier)
const {useState, useEffect, useRef} = React;

function api(path, opts){ return fetch(path, opts).then(r=>{ if(!r.ok) throw new Error('network'); return r.json(); }); }

function Avatar({name, color}){
  return (<div className="avatar" style={{background:color}}>{(name||'')[0]?.toUpperCase()||'M'}</div>);
}

function formatElapsed(s){
  const h = Math.floor(s/3600); const m = Math.floor((s%3600)/60); const sec = s%60;
  if(h>0) return `${h}h ${m}m ${sec}s`;
  if(m>0) return `${m}m ${sec}s`;
  return `${sec}s`;
}

function App(){
  const [subjects, setSubjects] = useState([]);
  const [dialogPrompt, setDialogPrompt] = useState('Nenhuma sessão ativa');
  const [answer, setAnswer] = useState('');
  const [listening, setListening] = useState(false);
  const [vu, setVu] = useState(0);
  const [memModal, setMemModal] = useState({open:false, items:[]});
  const [infoModal, setInfoModal] = useState({open:false, subject:null});
  const [currentSession, setCurrentSession] = useState(null); // {id, subjectId, startedAt, elapsed}
  const [currentTurnId, setCurrentTurnId] = useState(null);

  const recognitionRef = useRef(null);
  const listeningRef = useRef(false);
  const timerRef = useRef(null);

  // mount
  useEffect(()=>{ loadWithStats(); }, []);
  function load(){ api('/subjects').then(setSubjects).catch(e=>console.warn(e)); }
  async function loadWithStats(){
    try{
      const subs = await api('/subjects');
      const st = await api('/stats');
      const hoursMap = {};
      (st.hours||[]).forEach(h=> hoursMap[h.subject_id]=h.hours || 0);
      const merged = subs.map(s=> Object.assign({}, s, { studyHours: hoursMap[s.id] || 0 }));
      setSubjects(merged);
    }catch(e){ console.warn(e); load(); }
  }

  async function addSubject(name){ if(!name) return; await api('/subjects', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name }) }); await loadWithStats(); }
  async function saveNotes(subId, notes){ await api(`/subjects/${subId}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name: subjects.find(s=>s.id===subId).name, notes }) }); load(); }
  async function saveNoteToMemory(subId, text){ await api(`/subjects/${subId}/memory`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ type:'note', text }) }); }
  async function openMemory(subId){ const m = await api(`/subjects/${subId}/memory`); setMemModal({open:true, items:m.slice().reverse()}); }

  async function startSession(subId){
    const startedAt = Date.now();
    const res = await fetch('/sessions', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ subjectId: subId, startedAt }) });
    const js = await res.json();
    const persona = document.getElementById('persona')?.value || 'leigo';
  const start = await fetch('/dialog/start', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ sessionId: js.id, persona }) });
  const startJs = await start.json();
  setDialogPrompt(startJs.question);
  setCurrentTurnId(startJs.turnId || null);
    setAnswer('');
    setCurrentSession({ id: js.id, subjectId: subId, startedAt, elapsed: 0 });
  // refresh subjects/stats so UI shows updated time
  setTimeout(()=> loadWithStats(), 500);
  }

  async function finishSession(){
    if(!currentSession) return;
    const finishedAt = Date.now();
    const persona = document.getElementById('persona')?.value || null;
    await fetch(`/sessions/${currentSession.id}/finish`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ finishedAt, persona, score: null }) });
    setCurrentSession(null);
  setCurrentTurnId(null);
    setDialogPrompt('Nenhuma sessão ativa');
    clearInterval(timerRef.current); timerRef.current = null;
  // refresh stats after finishing
  setTimeout(()=> loadWithStats(), 500);
  }

  async function sendAnswer(){
    if(!currentSession){ alert('Nenhuma sessão ativa. Inicie uma sessão primeiro.'); return; }
    const sessionId = currentSession.id;
    const turnId = currentTurnId || '';
    const res = await fetch('/dialog/next', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ sessionId, turnId, studentAnswer: answer }) });
    if(!res.ok){ alert('Erro na conexão com o servidor'); return; }
    const js = await res.json();
    setDialogPrompt(js.question || js.summary || '');
    setAnswer('');
    setCurrentTurnId(js.turnId || (js.finished? null : null));
  }

  // STT + VU-meter (robust, single recognition instance)
  useEffect(()=>{
    if(!(window.SpeechRecognition||window.webkitSpeechRecognition)) return;
    const SR = window.SpeechRecognition||window.webkitSpeechRecognition;
    const r = new SR(); r.lang='pt-BR'; r.interimResults=true; r.continuous=true;
    const finalRef = { current: '' };
    r.onresult = (e)=>{
      let interim = '';
      for(let i=e.resultIndex;i<e.results.length;i++){
        const rr = e.results[i];
        if(rr.isFinal){ finalRef.current += rr[0].transcript + ' '; }
        else { interim += rr[0].transcript + ' '; }
      }
      const combined = (finalRef.current + interim).trim();
      setAnswer(combined);
      // VU: use interim words density as quick proxy
      const amp = Math.min(1, (interim.split(/\s+/).filter(Boolean).length)/6);
      setVu(Math.round(amp*100));
    };
    r.onerror = (ev)=>{ console.warn('stt error', ev); listeningRef.current = false; setListening(false); };
    r.onend = ()=>{ // keep listening if user hasn't stopped
      if(listeningRef.current){ try{ r.start(); }catch(e){ console.warn(e); listeningRef.current = false; setListening(false); } } else { setListening(false); }
    };
    recognitionRef.current = r;
    window.resetSTTFinal = () => { finalRef.current = ''; }; // expose for start/stop
    return ()=>{ try{ r.stop(); }catch(e){} }
  }, []);

  function start(){ 
    console.log('STT start requested'); 
    if(!recognitionRef.current) return alert('STT não suportado'); 
    window.resetSTTFinal && window.resetSTTFinal(); // reset accumulated text
    setAnswer(''); // clear answer field
    try{ listeningRef.current = true; recognitionRef.current.start(); setListening(true);}catch(e){console.warn(e);} 
  }
  function stop(){ 
    console.log('STT stop requested'); 
    if(!recognitionRef.current) return; 
    try{ listeningRef.current = false; recognitionRef.current.stop(); setListening(false); setVu(0);}catch(e){console.warn(e);} 
  }
  function toggleListen(){ if(listening) stop(); else start(); }

  // Timer for current session
  useEffect(()=>{
    if(currentSession){
      // clear old
      clearInterval(timerRef.current);
      timerRef.current = setInterval(()=>{
        setCurrentSession(prev => prev? Object.assign({}, prev, { elapsed: Math.floor((Date.now()-prev.startedAt)/1000) }) : prev);
      }, 1000);
    } else {
      clearInterval(timerRef.current); timerRef.current = null;
    }
    return ()=>{ clearInterval(timerRef.current); };
  }, [currentSession]);

  function openSubjectInfo(sub){ console.log('openSubjectInfo', sub && sub.id); setInfoModal({ open:true, subject: Object.assign({}, sub) }); }
  async function saveSubjectInfo(){ const s = infoModal.subject; await api(`/subjects/${s.id}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name: s.name, notes: s.notes || '', meta: s.meta || {} }) }); setInfoModal({open:false, subject:null}); load(); }

  return (
    <div className="wrap">
      <header>
        <div className="brand"><div className="logo">E</div><div><h1>Estudaí</h1><div className="muted">Organize + treine com diálogo socrático</div></div></div>
        <div className="muted">Local App</div>
      </header>

      <div className="layout">
        <div className="sidebar">
          <div className="card">
            <h3 style={{marginTop:0}}>Matérias</h3>
            <AddSubject onAdd={addSubject} />
            <div style={{marginTop:12,display:'flex',flexDirection:'column',gap:12}}>
              {subjects.map((s,i)=> (
                <div key={s.id} className="subject-card" onClick={()=>openSubjectInfo(s)} style={{cursor:'pointer'}}>
                  <div className="subject-head">
                    <Avatar name={s.name} color={["#ef4444","#f97316","#f59e0b","#10b981","#06b6d4","#4f46e5"][i%6]} />
                    <div style={{flex:1}}>
                      <div style={{fontWeight:700}}>{s.name}</div>
                          <div style={{display:'flex',gap:8,alignItems:'center'}}>
                            <div className="muted">{(s.notes||'').substring(0,80)}{(s.notes||'').length>80? '...' : ''}</div>
                            <div className="muted" style={{marginLeft:8}}>Tempo estudado: <strong>{s.studyHours? (Math.round(s.studyHours*100)/100)+'h' : '—'}</strong></div>
                          </div>
                    </div>
                  </div>
                  <textarea className="note" value={s.notes||''} onChange={(e)=>{ const copy = subjects.map(x=> x.id===s.id? Object.assign({},x,{notes:e.target.value}):x); setSubjects(copy); }} />
                  <div className="actions">
                    <button className="btn" onClick={(ev)=>{ ev.stopPropagation(); saveNotes(s.id, s.notes||''); }}>Salvar notas</button>
                    <button className="btn ghost" onClick={async (ev)=>{ ev.stopPropagation(); await saveNoteToMemory(s.id, s.notes||''); alert('nota salva na memória'); }}>Salvar memória</button>
                    <button className="btn ghost" onClick={(ev)=>{ ev.stopPropagation(); openMemory(s.id); }}>Ver memória</button>
                    <button className="btn ghost" onClick={(ev)=>{ ev.stopPropagation(); startSession(s.id); }}>Iniciar sessão</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="dialog-area">
          <div className="card dialog-card">
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <div>
                <div className="muted">Persona</div>
                <select id="persona"><option value="leigo">Leigo</option><option value="crianca">Criança</option><option value="especialista">Especialista</option></select>
              </div>
              <div style={{display:'flex',alignItems:'center',gap:12}}>
                <div style={{display:'flex',flexDirection:'column',alignItems:'flex-end'}}>
                  <div className="muted">Tempo</div>
                  <div style={{fontWeight:700}}>{currentSession? formatElapsed(currentSession.elapsed || 0) : '—'}</div>
                </div>
                <div style={{display:'flex',alignItems:'center',gap:8}}>
                  <div className="muted">Ouvir</div>
                  <div style={{display:'flex',alignItems:'center',gap:8}}>
                    <div className="vu" aria-hidden><i style={{width: `${vu}%`}}></i></div>
                    <button className="btn" onClick={toggleListen}>{listening? 'Parar' : 'Ouvir'}</button>
                  </div>
                </div>
              </div>
            </div>

            <div style={{marginTop:12}}>
              <div style={{fontWeight:700,marginBottom:8}}>Diálogo</div>
              <div style={{minHeight:64,background:'#f8fafc',padding:12,borderRadius:8,border:'1px solid #eef2ff'}} id="dialog-prompt">{dialogPrompt}</div>
              <textarea id="answer-text" value={answer} onChange={(e)=>setAnswer(e.target.value)} style={{width:'100%',minHeight:120,marginTop:10,borderRadius:8,padding:10}} />
              <div style={{display:'flex',gap:8,marginTop:10}}>
                <button className="btn" onClick={sendAnswer}>Enviar resposta</button>
                <button className="btn ghost" onClick={()=>{ setAnswer(''); }}>Limpar</button>
                {currentSession && <button className="btn danger" onClick={finishSession}>Finalizar Sessão</button>}
              </div>
            </div>
          </div>
        </div>
      </div>

      {memModal.open && (
        <div className="modal-backdrop" onClick={()=>setMemModal({open:false,items:[]})}>
          <div className="modal" onClick={(e)=>e.stopPropagation()}>
            <h3>Memória</h3>
            <div style={{maxHeight:360,overflow:'auto'}}>
              {memModal.items.map((m,i)=> (
                <div key={i} className="mem-item"><div className="muted">[{m.type}] {new Date(m.at).toLocaleString()}</div><div>{m.text}</div></div>
              ))}
            </div>
            <div style={{display:'flex',justifyContent:'flex-end',marginTop:10}}><button className="btn" onClick={()=>setMemModal({open:false,items:[]})}>Fechar</button></div>
          </div>
        </div>
      )}

      {infoModal.open && (
        <div className="modal-backdrop" onClick={()=>setInfoModal({open:false,subject:null})}>
          <div className="modal" onClick={(e)=>e.stopPropagation()} style={{width:540}}>
            <h3>Informações da Matéria</h3>
            <div style={{display:'flex',flexDirection:'column',gap:8}}>
              <label>Nome</label>
              <input value={infoModal.subject.name} onChange={(e)=> setInfoModal(s=> Object.assign({}, s, { subject: Object.assign({}, s.subject, { name: e.target.value }) }))} />
              <label>Descrição / notas</label>
              <textarea value={infoModal.subject.notes||''} onChange={(e)=> setInfoModal(s=> Object.assign({}, s, { subject: Object.assign({}, s.subject, { notes: e.target.value }) }))} />
              <label>Distribuição de pontos (ex: P1:40,P2:60)</label>
              <input value={(infoModal.subject.meta && infoModal.subject.meta.grades) ? Object.entries(infoModal.subject.meta.grades).map(([k,v])=>`${k}:${v}`).join(',') : ''}
                onChange={(e)=>{
                  const txt = e.target.value; const grades = {};
                  txt.split(',').map(p=>p.trim()).filter(Boolean).forEach(pair=>{ const [k,v]=pair.split(':'); if(k && v) grades[k.trim()]=Number(v.trim()); });
                  setInfoModal(s=> Object.assign({}, s, { subject: Object.assign({}, s.subject, { meta: Object.assign({}, s.subject.meta || {}, { grades }) }) }));
                }} />
            </div>
            <div style={{display:'flex',justifyContent:'flex-end',gap:8,marginTop:12}}>
              <button className="btn ghost" onClick={()=>setInfoModal({open:false,subject:null})}>Cancelar</button>
              <button className="btn" onClick={saveSubjectInfo}>Salvar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AddSubject({onAdd}){
  const [name, setName] = useState('');
  return (
    <div style={{display:'flex',gap:8}}>
      <input placeholder="Nome da matéria" value={name} onChange={e=>setName(e.target.value)} style={{flex:1,padding:8,borderRadius:8,border:'1px solid #eef2ff'}} />
      <button className="btn" onClick={()=>{ onAdd(name); setName(''); }}>Adicionar</button>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root') || document.body.appendChild(document.createElement('div'))).render(<App />);
