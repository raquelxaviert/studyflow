import React, { useEffect, useState, useRef } from 'react'

function api(path, opts){ return fetch(path, opts).then(r=>{ if(!r.ok) throw new Error('network'); return r.json(); }); }

function Avatar({name, color}){ return <div className="avatar" style={{background:color}}>{(name||'')[0]?.toUpperCase()||'M'}</div> }

export default function App(){
  const [subjects, setSubjects] = useState([])
  const [dialogPrompt, setDialogPrompt] = useState('Nenhuma sessão ativa')
  const [answer, setAnswer] = useState('')
  const [listening, setListening] = useState(false)
  const [vu, setVu] = useState(0)
  const [memModal, setMemModal] = useState({open:false, items:[]})
  const recognitionRef = useRef(null)

  useEffect(()=>{ load(); }, [])
  function load(){ api('/subjects').then(setSubjects).catch(e=>console.warn(e)); }

  async function addSubject(name){ if(!name) return; await api('/subjects', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name }) }); load(); }
  async function saveNotes(subId, notes){ await api(`/subjects/${subId}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name: subjects.find(s=>s.id===subId).name, notes }) }); load(); }
  async function saveNoteToMemory(subId, text){ await api(`/subjects/${subId}/memory`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ type:'note', text }) }); }
  async function openMemory(subId){ const m = await api(`/subjects/${subId}/memory`); setMemModal({open:true, items:m.slice().reverse()}); }

  async function startSession(subId){ const res = await fetch('/sessions', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ subjectId: subId }) }); const js = await res.json(); const persona = document.getElementById('persona')?.value || 'leigo'; const start = await fetch('/dialog/start', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ sessionId: js.id, persona }) }); const startJs = await start.json(); setDialogPrompt(startJs.question); setAnswer(''); }

  async function sendAnswer(){ const res = await fetch('/dialog/next', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ sessionId: null, turnId: '', studentAnswer: answer }) }); const js = await res.json(); setDialogPrompt(js.question || js.summary || ''); }

  // STT + VU-meter
  useEffect(()=>{
    if(!(window.SpeechRecognition||window.webkitSpeechRecognition)) return;
    const SR = window.SpeechRecognition||window.webkitSpeechRecognition;
    const r = new SR(); r.lang='pt-BR'; r.interimResults=true; r.continuous=true;
    r.onresult = (e)=>{
      let interim=''; let fin='';
      for(let i=e.resultIndex;i<e.results.length;i++){ const rr=e.results[i]; if(rr.isFinal) fin+=rr[0].transcript+' '; else interim+=rr[0].transcript+' '; }
      const text = (fin+interim).trim();
      setAnswer(text);
      const amp = Math.min(1, (interim.split(/\s+/).filter(Boolean).length)/6);
      setVu(Math.round(amp*100));
    };
    r.onerror = ()=>{ stop(); };
    r.onend = ()=>{ if(listening) try{ r.start(); }catch(e){} };
    recognitionRef.current = r;
    return ()=>{ try{ r.stop(); }catch(e){} }
  }, [listening]);

  function start(){ if(!recognitionRef.current) return alert('STT não suportado'); try{ recognitionRef.current.start(); setListening(true);}catch(e){console.warn(e);} }
  function stop(){ if(!recognitionRef.current) return; try{ recognitionRef.current.stop(); setListening(false); setVu(0);}catch(e){console.warn(e);} }
  function toggleListen(){ if(listening) stop(); else start(); }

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
                <div key={s.id} className="subject-card">
                  <div className="subject-head">
                    <Avatar name={s.name} color={["#ef4444","#f97316","#f59e0b","#10b981","#06b6d4","#4f46e5"][i%6]} />
                    <div style={{flex:1}}>
                      <div style={{fontWeight:700}}>{s.name}</div>
                      <div className="muted">{(s.notes||'').substring(0,80)}{(s.notes||'').length>80? '...' : ''}</div>
                    </div>
                  </div>
                  <textarea className="note" value={s.notes||''} onChange={(e)=>{ const copy = subjects.map(x=> x.id===s.id? Object.assign({},x,{notes:e.target.value}):x); setSubjects(copy); }} />
                  <div className="actions">
                    <button className="btn" onClick={()=>saveNotes(s.id, s.notes||'')}>Salvar notas</button>
                    <button className="btn ghost" onClick={async ()=>{ await saveNoteToMemory(s.id, s.notes||''); alert('nota salva na memória'); }}>Salvar memória</button>
                    <button className="btn ghost" onClick={()=>openMemory(s.id)}>Ver memória</button>
                    <button className="btn ghost" onClick={()=> startSession(s.id)}>Iniciar sessão</button>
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
                <div className="muted">Ouvir</div>
                <div style={{display:'flex',alignItems:'center',gap:8}}>
                  <div className="vu" aria-hidden><i style={{width: `${vu}%`}}></i></div>
                  <button className="btn" onClick={toggleListen}>{listening? 'Parar' : 'Ouvir'}</button>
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
    </div>
  )
}

function AddSubject({onAdd}){
  const [name, setName] = useState('')
  return (
    <div style={{display:'flex',gap:8}}>
      <input placeholder="Nome da matéria" value={name} onChange={e=>setName(e.target.value)} style={{flex:1,padding:8,borderRadius:8,border:'1px solid #eef2ff'}} />
      <button className="btn" onClick={()=>{ onAdd(name); setName(''); }}>Adicionar</button>
    </div>
  )
}
