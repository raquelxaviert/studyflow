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
  const [speaking, setSpeaking] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [selectedVoice, setSelectedVoice] = useState(null);
  const [availableVoices, setAvailableVoices] = useState([]);
  const [elevenLabsVoices, setElevenLabsVoices] = useState([]);
  const [elevenLabsApiKey, setElevenLabsApiKey] = useState(localStorage.getItem('elevenLabsApiKey') || '');
  const [memModal, setMemModal] = useState({open:false, items:[]});
  const [infoModal, setInfoModal] = useState({open:false, subject:null});
  const [conversationModal, setConversationModal] = useState({open:false});
  const [currentSession, setCurrentSession] = useState(null); // {id, subjectId, startedAt, elapsed}
  const [currentTurnId, setCurrentTurnId] = useState(null);
  const [conversationHistory, setConversationHistory] = useState([]); // Track conversation exchanges
  const [activeTab, setActiveTab] = useState('subjects'); // 'subjects' or 'sessions'
  const [sessions, setSessions] = useState([]); // Session history
  const [subjectTabs, setSubjectTabs] = useState({}); // Track active tab for each subject {subjectId: 'info'|'activities'|'sessions'|'charts'}
  const [activities, setActivities] = useState({}); // Activities by subject {subjectId: [activities]}
  const [confidenceModal, setConfidenceModal] = useState({open: false, sessionId: null});

  const recognitionRef = useRef(null);
  const listeningRef = useRef(false);
  const timerRef = useRef(null);
  const conversationRef = useRef(null);

  // mount
  useEffect(()=>{ 
    loadWithStats();
    loadSessions();
    loadElevenLabsConfig();
  }, []);
  
  async function loadElevenLabsConfig() {
    try {
      const config = await api('/elevenlabs-config');
      if (config.apiKey) {
        setElevenLabsApiKey(config.apiKey);
        // Don't store in localStorage since it comes from server
      }
    } catch (e) {
      console.warn('Failed to load ElevenLabs config:', e);
    }
  }
  function load(){ api('/subjects').then(setSubjects).catch(e=>console.warn(e)); }
  async function loadSessions(){ 
    try {
      const sessionsData = await api('/sessions');
      setSessions(sessionsData);
    } catch(e) { 
      console.warn(e); 
    }
  }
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

  async function loadSessions(){
    try{
      const sessionData = await api('/sessions');
      setSessions(sessionData);
    }catch(e){ console.warn('Failed to load sessions:', e); }
  }

  async function addSubject(name){ if(!name) return; await api('/subjects', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name }) }); await loadWithStats(); }
  async function saveNotes(subId, notes){ await api(`/subjects/${subId}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name: subjects.find(s=>s.id===subId).name, notes }) }); load(); }
  async function saveOverview(subId, overview){ await api(`/subjects/${subId}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name: subjects.find(s=>s.id===subId).name, notes: subjects.find(s=>s.id===subId).notes, overview }) }); load(); }
  async function saveNoteToMemory(subId, text){ await api(`/subjects/${subId}/memory`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ type:'note', text }) }); }
  async function openMemory(subId){ const m = await api(`/subjects/${subId}/memory`); setMemModal({open:true, items:m.slice().reverse()}); }

  async function startSession(subId){
    const startedAt = Date.now();
    const res = await fetch('/sessions', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ subjectId: subId, startedAt }) });
    const js = await res.json();
    const persona = document.getElementById('persona')?.value || 'leigo';
    
    // Get subject info for context
    const subject = subjects.find(s => s.id === subId);
    const subjectContext = {
      name: subject?.name || '',
      overview: subject?.overview || '',
      notes: subject?.notes || ''
    };
    
    const start = await fetch('/dialog/start', { 
      method:'POST', 
      headers:{'Content-Type':'application/json'}, 
      body: JSON.stringify({ 
        sessionId: js.id, 
        persona,
        subjectContext 
      }) 
    });
    const startJs = await start.json();
    setDialogPrompt(startJs.question || 'Conte-me o que você estudou sobre este assunto!');
    setCurrentTurnId(startJs.turnId || null);
    setAnswer('');
    setConversationHistory([]); // Reset conversation history
    setCurrentSession({ id: js.id, subjectId: subId, startedAt, elapsed: 0 });
    // refresh subjects/stats so UI shows updated time
    setTimeout(()=> loadWithStats(), 500);
  }

  async function finishSession(){
    if(!currentSession) return;
    
    // Stop timer immediately when user clicks finish
    clearInterval(timerRef.current); 
    timerRef.current = null;
    
    // Show confidence modal before finishing
    setConfidenceModal({open: true, sessionId: currentSession.id});
  }

  async function finishSessionWithConfidence(confidence) {
    if(!currentSession) return;
    
    const finishedAt = Date.now();
    const persona = document.getElementById('persona')?.value || null;
    await fetch(`/sessions/${currentSession.id}/finish`, { 
      method:'POST', 
      headers:{'Content-Type':'application/json'}, 
      body: JSON.stringify({ finishedAt, persona, score: null, confidence }) 
    });
    
    setConfidenceModal({open: false, sessionId: null});
    setCurrentSession(null);
    setCurrentTurnId(null);
    setDialogPrompt('Nenhuma sessão ativa');
    setConversationHistory([]); // Clear conversation history
    clearInterval(timerRef.current); timerRef.current = null;
    // refresh stats and sessions after finishing
    setTimeout(()=> {
      loadWithStats();
      loadSessions();
    }, 500);
  }

  async function sendAnswer(){
    if(!currentSession){ alert('Nenhuma sessão ativa. Inicie uma sessão primeiro.'); return; }
    if(!answer.trim()){ alert('Digite uma resposta primeiro.'); return; }
    
    // Add user's answer to conversation history
    const userMessage = { type: 'user', text: answer, timestamp: Date.now() };
    setConversationHistory(prev => [...prev, userMessage]);
    
    const sessionId = currentSession.id;
    const turnId = currentTurnId || '';
    const userAnswer = answer;
    setAnswer(''); // Clear input immediately
    
    const res = await fetch('/dialog/next', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ sessionId, turnId, studentAnswer: userAnswer }) });
    if(!res.ok){ alert('Erro na conexão com o servidor'); return; }
    const js = await res.json();
    
    const aiResponse = js.question || js.summary || 'Sessão finalizada!';
    setDialogPrompt(aiResponse);
    
    // Add AI's response to conversation history
    const aiMessage = { type: 'ai', text: aiResponse, timestamp: Date.now(), finished: js.finished };
    setConversationHistory(prev => [...prev, aiMessage]);
    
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

  // TTS (Text-to-Speech) functions with natural voice and ElevenLabs integration
  useEffect(() => {
    // Load browser voices
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      const portugueseVoices = voices.filter(voice => 
        voice.lang.startsWith('pt') || 
        voice.name.toLowerCase().includes('portuguese') ||
        voice.name.toLowerCase().includes('brasil')
      );
      
      // Prefer female voices as they tend to sound more natural for educational content
      const preferredVoices = portugueseVoices.sort((a, b) => {
        // Prioritize Brazilian Portuguese
        if (a.lang === 'pt-BR' && b.lang !== 'pt-BR') return -1;
        if (b.lang === 'pt-BR' && a.lang !== 'pt-BR') return 1;
        
        // Prefer female voices
        const aFemale = a.name.toLowerCase().includes('female') || a.name.toLowerCase().includes('feminina');
        const bFemale = b.name.toLowerCase().includes('female') || b.name.toLowerCase().includes('feminina');
        if (aFemale && !bFemale) return -1;
        if (bFemale && !aFemale) return 1;
        
        return 0;
      });
      
      setAvailableVoices(portugueseVoices);
      if (preferredVoices.length > 0 && !selectedVoice) {
        setSelectedVoice(preferredVoices[0]);
      }
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    
    // Load ElevenLabs voices if API key is available
    if (elevenLabsApiKey) {
      loadElevenLabsVoices();
    }
  }, [elevenLabsApiKey]); // Removed selectedVoice from dependencies to prevent reset loop

  async function loadElevenLabsVoices() {
    if (!elevenLabsApiKey) return;
    
    try {
      const response = await fetch('https://api.elevenlabs.io/v1/voices', {
        headers: {
          'xi-api-key': elevenLabsApiKey
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        let voices = data.voices.filter(voice => 
          voice.labels?.language?.includes('Portuguese') || 
          voice.labels?.accent?.includes('brazilian') ||
          voice.name.toLowerCase().includes('portuguese') ||
          voice.name.toLowerCase().includes('brazilian')
        );
        
        // If no Portuguese voices found, add some popular Brazilian voices as fallback
        if (voices.length === 0) {
          voices = [
            { voice_id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George (EN)', labels: { gender: 'male' } },
            { voice_id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam (EN)', labels: { gender: 'male' } },
            { voice_id: 'EXAVITQu4vr4xnSDxMaL', name: 'Bella (EN)', labels: { gender: 'female' } },
            { voice_id: 'ErXwobaYiN019PkySvjV', name: 'Antoni (EN)', labels: { gender: 'male' } }
          ];
        }
        
        setElevenLabsVoices(voices);
        if (voices.length > 0 && !selectedVoice) {
          // Look for "Indomitable Lion" voice first
          const indomitableVoice = voices.find(v => v.name.toLowerCase().includes('indomitable lion'));
          if (indomitableVoice) {
            setSelectedVoice(indomitableVoice);
          } else {
            // Prefer female voices for educational content
            const femaleVoice = voices.find(v => v.labels?.gender === 'female') || voices[0];
            setSelectedVoice(femaleVoice);
          }
        }
      } else {
        console.error('Failed to load ElevenLabs voices:', response.statusText);
        // Set default voices if API fails - but don't override user selection
        const defaultVoices = [
          { voice_id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George (Default)', labels: { gender: 'male' } },
          { voice_id: 'EXAVITQu4vr4xnSDxMaL', name: 'Bella (Default)', labels: { gender: 'female' } }
        ];
        setElevenLabsVoices(defaultVoices);
        if (!selectedVoice) {
          setSelectedVoice(defaultVoices[1]); // Only set default if no voice selected
        }
      }
    } catch (error) {
      console.error('Error loading ElevenLabs voices:', error);
      // Set default voices if network fails - but don't override user selection
      const defaultVoices = [
        { voice_id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George (Offline)', labels: { gender: 'male' } },
        { voice_id: 'EXAVITQu4vr4xnSDxMaL', name: 'Bella (Offline)', labels: { gender: 'female' } }
      ];
      setElevenLabsVoices(defaultVoices);
      if (!selectedVoice) {
        setSelectedVoice(defaultVoices[1]); // Only set default if no voice selected
      }
    }
  }

  async function speakTextElevenLabs(text) {
    if (!elevenLabsApiKey || !selectedVoice) {
      console.warn('ElevenLabs API key or voice not configured');
      return;
    }

    try {
      const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${selectedVoice.voice_id}`, {
        method: 'POST',
        headers: {
          'Accept': 'audio/mpeg',
          'Content-Type': 'application/json',
          'xi-api-key': elevenLabsApiKey
        },
        body: JSON.stringify({
          text: text,
          model_id: 'eleven_multilingual_v2', // Latest multilingual model
          output_format: 'mp3_44100_128', // High quality audio format
          voice_settings: {
            stability: 0.5, // Lower for more expressive speech
            similarity_boost: 0.8, // Higher for better voice matching
            style: 0.3, // Moderate style for educational content
            use_speaker_boost: true
          }
        })
      });

      if (response.ok) {
        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);
        
        setSpeaking(true);
        audio.onended = () => {
          setSpeaking(false);
          URL.revokeObjectURL(audioUrl);
        };
        audio.onerror = () => {
          setSpeaking(false);
          URL.revokeObjectURL(audioUrl);
          console.error('Audio playback failed');
        };
        
        await audio.play();
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.error('ElevenLabs TTS failed:', response.statusText, errorData);
        // Fallback to browser TTS
        speakTextBrowser(text);
      }
    } catch (error) {
      console.error('ElevenLabs TTS error:', error);
      // Fallback to browser TTS
      speakTextBrowser(text);
    }
  }

  function speakTextBrowser(text) {
    // Stop any current speech
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Use selected voice or fallback to best available
    if (selectedVoice && !selectedVoice.voice_id) {
      utterance.voice = selectedVoice;
    }
    
    utterance.lang = 'pt-BR';
    utterance.rate = 0.85; // Slower for better comprehension
    utterance.pitch = 1.1; // Slightly higher pitch sounds more engaging
    utterance.volume = 0.9;
    
    // Add natural pauses for better flow
    const processedText = text
      .replace(/\./g, '. ') // Pause after periods
      .replace(/\?/g, '? ') // Pause after questions
      .replace(/,/g, ', ') // Short pause after commas
      .replace(/:/g, ': ') // Pause after colons
      .replace(/\s+/g, ' ') // Normalize spaces
      .trim();
    
    utterance.text = processedText;
    
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    
    window.speechSynthesis.speak(utterance);
  }

  function speakText(text) {
    if (!ttsEnabled || !text.trim()) return;
    
    // Use ElevenLabs if API key is available and voice is from ElevenLabs
    if (elevenLabsApiKey && selectedVoice && selectedVoice.voice_id) {
      speakTextElevenLabs(text);
    } else {
      speakTextBrowser(text);
    }
  }
  
  function stopSpeaking() {
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }
  
  function toggleTTS() {
    setTtsEnabled(!ttsEnabled);
    if (speaking) stopSpeaking();
  }

  function saveElevenLabsApiKey(apiKey) {
    setElevenLabsApiKey(apiKey);
    // Only store in localStorage as backup if not coming from server
    if (apiKey) {
      localStorage.setItem('elevenLabsApiKey', apiKey);
      loadElevenLabsVoices();
    }
  }

  // Auto-speak dialog prompts when they change
  useEffect(() => {
    if (dialogPrompt && dialogPrompt !== 'Nenhuma sessão ativa' && ttsEnabled) {
      // Small delay to ensure UI is updated first
      setTimeout(() => speakText(dialogPrompt), 500);
    }
  }, [dialogPrompt, ttsEnabled]);

  // Auto-scroll conversation history to bottom when new messages are added
  useEffect(() => {
    if (conversationRef.current && conversationHistory.length > 0) {
      conversationRef.current.scrollTop = conversationRef.current.scrollHeight;
    }
  }, [conversationHistory]);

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
  async function saveSubjectInfo(){ const s = infoModal.subject; await api(`/subjects/${s.id}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name: s.name, notes: s.notes || '', overview: s.overview || '', meta: s.meta || {} }) }); setInfoModal({open:false, subject:null}); load(); }

  // Activity management functions
  function getSubjectTab(subjectId) {
    return subjectTabs[subjectId] || 'info';
  }

  function setSubjectTab(subjectId, tab) {
    setSubjectTabs(prev => ({...prev, [subjectId]: tab}));
  }

  function addActivity(subjectId) {
    const newActivity = {
      id: Date.now().toString(),
      label: '',
      type: 'prova', // prova, trabalho, atividade
      date: '',
      difficulty: 5,
      value: 10,
      grade: '',
      notes: ''
    };
    
    setActivities(prev => ({
      ...prev,
      [subjectId]: [...(prev[subjectId] || []), newActivity]
    }));
  }

  function updateActivity(subjectId, activityId, updates) {
    setActivities(prev => ({
      ...prev,
      [subjectId]: (prev[subjectId] || []).map(activity => 
        activity.id === activityId ? {...activity, ...updates} : activity
      )
    }));
  }

  function deleteActivity(subjectId, activityId) {
    setActivities(prev => ({
      ...prev,
      [subjectId]: (prev[subjectId] || []).filter(activity => activity.id !== activityId)
    }));
  }

  return (
    <div className="wrap">
      <header>
        <div className="brand"><div className="logo">E</div><div><h1>Estudaí</h1><div className="muted">Organize + aprenda ensinando</div></div></div>
        <div className="muted">Local App</div>
      </header>

      <div className="layout">
        <div className="sidebar">
          <div className="card" style={{height:'calc(100vh - 120px)', display:'flex', flexDirection:'column'}}>
            
            {/* Tabs */}
            <div style={{display:'flex', borderBottom:'1px solid #e5e7eb', marginBottom:12}}>
              <button 
                onClick={() => setActiveTab('subjects')}
                style={{
                  flex:1,
                  padding:'8px 12px',
                  border:'none',
                  background: activeTab === 'subjects' ? '#3b82f6' : 'transparent',
                  color: activeTab === 'subjects' ? 'white' : '#6b7280',
                  fontWeight: activeTab === 'subjects' ? 600 : 400,
                  borderRadius:'4px 4px 0 0',
                  cursor:'pointer'
                }}
              >
                📚 Matérias
              </button>
              <button 
                onClick={() => setActiveTab('sessions')}
                style={{
                  flex:1,
                  padding:'8px 12px',
                  border:'none',
                  background: activeTab === 'sessions' ? '#3b82f6' : 'transparent',
                  color: activeTab === 'sessions' ? 'white' : '#6b7280',
                  fontWeight: activeTab === 'sessions' ? 600 : 400,
                  borderRadius:'4px 4px 0 0',
                  cursor:'pointer'
                }}
              >
                📊 Sessões
              </button>
            </div>

            {/* Tab Content */}
            {activeTab === 'subjects' && (
              <>
                <h3 style={{marginTop:0, marginBottom:12}}>Matérias</h3>
                <AddSubject onAdd={addSubject} />
                <div style={{
                  marginTop:12,
                  display:'flex',
                  flexDirection:'column',
                  gap:12,
                  overflowY:'auto',
                  flex:1,
                  paddingRight:8
                }}>
                  {subjects.map((s,i)=> (
                    <SubjectCard 
                      key={s.id} 
                      subject={s} 
                      color={["#ef4444","#f97316","#f59e0b","#10b981","#06b6d4","#4f46e5"][i%6]}
                      activeTab={getSubjectTab(s.id)}
                      onTabChange={(tab) => setSubjectTab(s.id, tab)}
                      activities={activities[s.id] || []}
                      onAddActivity={() => addActivity(s.id)}
                      onUpdateActivity={(activityId, updates) => updateActivity(s.id, activityId, updates)}
                      onDeleteActivity={(activityId) => deleteActivity(s.id, activityId)}
                      sessions={sessions.filter(session => session.subject_id === s.id)}
                      onSaveNotes={(notes) => saveNotes(s.id, notes)}
                      onSaveToMemory={async (text) => { await saveNoteToMemory(s.id, text); alert('nota salva na memória'); }}
                      onOpenMemory={() => openMemory(s.id)}
                      onStartSession={() => startSession(s.id)}
                      onUpdateSubject={(updates) => {
                        const copy = subjects.map(x => x.id === s.id ? {...x, ...updates} : x);
                        setSubjects(copy);
                      }}
                    />
                  ))}
                </div>
              </>
            )}

            {activeTab === 'sessions' && (
              <>
                <h3 style={{marginTop:0, marginBottom:12}}>Histórico de Sessões</h3>
                <div style={{
                  display:'flex',
                  flexDirection:'column',
                  gap:8,
                  overflowY:'auto',
                  flex:1,
                  paddingRight:8
                }}>
                  {sessions.length === 0 ? (
                    <div style={{padding:20, textAlign:'center', color:'#6b7280'}}>
                      Nenhuma sessão ainda
                    </div>
                  ) : (
                    sessions.map((session, i) => {
                      const subject = subjects.find(s => s.id === session.subject_id);
                      const duration = session.finished_at 
                        ? Math.floor((session.finished_at - session.started_at) / 1000)
                        : 0;
                      const startDate = new Date(session.started_at);
                      
                      return (
                        <div key={session.id} style={{
                          padding:12,
                          border:'1px solid #e5e7eb',
                          borderRadius:8,
                          background:'#f9fafb'
                        }}>
                          <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:4}}>
                            <div style={{fontWeight:600, color:'#374151'}}>
                              {subject ? subject.name : 'Matéria removida'}
                            </div>
                            <div style={{fontSize:12, color:'#6b7280'}}>
                              {session.persona || 'leigo'}
                            </div>
                          </div>
                          <div style={{fontSize:12, color:'#6b7280', marginBottom:4}}>
                            📅 {startDate.toLocaleDateString('pt-BR')} às {startDate.toLocaleTimeString('pt-BR')}
                          </div>
                          <div style={{fontSize:12, color:'#6b7280'}}>
                            ⏱️ Duração: {formatElapsed(duration)}
                            {session.score && (
                              <span style={{marginLeft:8}}>
                                🎯 Score: {session.score}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        <div className="dialog-area">
          <div className="card dialog-card">
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <div style={{display:'flex',alignItems:'center',gap:12}}>
                <div>
                  <div className="muted">Persona</div>
                  <select id="persona"><option value="leigo">Leigo</option><option value="crianca">Criança</option><option value="especialista">Especialista</option></select>
                </div>
              </div>
              <div style={{display:'flex',alignItems:'center',gap:12}}>
                <div style={{display:'flex',flexDirection:'column',alignItems:'flex-end'}}>
                  <div className="muted">Tempo</div>
                  <div style={{fontWeight:700}}>{currentSession? formatElapsed(currentSession.elapsed || 0) : '—'}</div>
                </div>
              </div>
            </div>

            {/* Audio Controls Panel */}
            <div style={{
              marginTop:12,
              padding:8,
              background:'#f8fafc',
              borderRadius:8,
              border:'1px solid #e5e7eb',
              display:'flex',
              justifyContent:'space-between',
              alignItems:'center',
              gap:12
            }}>
              <div style={{fontSize:14,fontWeight:600,color:'#374151'}}>Controles de Áudio</div>
              
              <div style={{display:'flex',alignItems:'center',gap:12}}>
                {/* Speech Recognition */}
                <div style={{display:'flex',alignItems:'center',gap:6}}>
                  <div className="muted" style={{fontSize:12}}>Ouvir</div>
                  <div className="vu" aria-hidden style={{width:40,height:8}}><i style={{width: `${vu}%`}}></i></div>
                  <button 
                    className="btn" 
                    onClick={toggleListen} 
                    disabled={!currentSession}
                    style={{
                      background: listening ? '#10b981' : '#6b7280',
                      padding:'4px 8px',
                      fontSize:12,
                      opacity: !currentSession ? 0.5 : 1,
                      cursor: !currentSession ? 'not-allowed' : 'pointer'
                    }}
                  >
                    {listening ? 'ON' : 'OFF'}
                  </button>
                </div>

                {/* Text to Speech */}
                <div style={{display:'flex',alignItems:'center',gap:6}}>
                  <div className="muted" style={{fontSize:12}}>Falar</div>
                  <div style={{width:8,height:8,borderRadius:'50%',background:speaking?'#ef4444':'#10b981',transition:'background 0.3s'}}></div>
                  <button 
                    className="btn" 
                    onClick={toggleTTS} 
                    style={{
                      background:ttsEnabled?'#10b981':'#6b7280',
                      padding:'4px 8px',
                      fontSize:12
                    }}
                  >
                    {ttsEnabled? 'ON' : 'OFF'}
                  </button>
                </div>

                {/* Voice Selection */}
                <div style={{display:'flex',alignItems:'center',gap:6}}>
                  <div className="muted" style={{fontSize:12}}>Voz</div>
                  <select 
                    value={selectedVoice?.voice_id || selectedVoice?.name || ''} 
                    onChange={(e) => {
                      console.log('Voice selection changed to:', e.target.value);
                      // Try ElevenLabs voices first
                      let voice = elevenLabsVoices.find(v => v.voice_id === e.target.value);
                      if (!voice) {
                        // Then try browser voices
                        voice = availableVoices.find(v => v.name === e.target.value);
                      }
                      console.log('Found voice:', voice);
                      if (voice) {
                        setSelectedVoice(voice);
                      }
                    }} 
                    style={{padding:'4px 8px',borderRadius:4,border:'1px solid #d1d5db',fontSize:12,maxWidth:140}}
                  >
                    <option value="">Selecionar...</option>
                    
                    {/* ElevenLabs voices (premium) */}
                    {elevenLabsVoices.length > 0 && (
                      <optgroup label="🎭 ElevenLabs">
                        {elevenLabsVoices.map(voice => (
                          <option key={voice.voice_id} value={voice.voice_id}>
                            {voice.name.split(' ')[0]} {voice.labels?.gender === 'female' ? '♀️' : '♂️'}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    
                    {/* Browser voices (free) */}
                    {availableVoices.length > 0 && (
                      <optgroup label="🤖 Browser">
                        {availableVoices.map(voice => (
                          <option key={voice.name} value={voice.name}>
                            {voice.name.split(' ')[0]} {voice.lang === 'pt-BR' ? '🇧🇷' : '🇵🇹'}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                  
                  <button className="btn ghost" onClick={() => speakText('Olá! Esta é a voz selecionada.')} disabled={speaking} style={{padding:'4px 6px',fontSize:11}}>Test</button>
                  {speaking && <button className="btn ghost" onClick={stopSpeaking} style={{padding:'4px 6px',fontSize:11}}>Stop</button>}
                </div>
              </div>
            </div>

            <div style={{marginTop:12}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
                <div style={{fontWeight:700}}>Diálogo</div>
              </div>
              
              {/* Conversation History */}
              {conversationHistory.length > 0 && (
                <div style={{marginBottom:12}}>
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
                    <div style={{fontWeight:600,color:'#6b7280'}}>Histórico da Conversa:</div>
                    <button 
                      className="btn ghost" 
                      onClick={()=>setConversationModal({open:true})}
                      style={{padding:'4px 8px',fontSize:12,minWidth:'auto'}}
                      title="Expandir histórico"
                    >
                      ⤡
                    </button>
                  </div>
                  <div 
                    ref={conversationRef}
                    style={{maxHeight:120,overflow:'auto',border:'1px solid #e5e7eb',borderRadius:8,padding:8,background:'#fafafa'}}
                  >
                    {conversationHistory.map((message, index) => (
                      <div key={index} style={{
                        marginBottom:8,
                        padding:8,
                        borderRadius:6,
                        background: message.type === 'user' ? '#dbeafe' : '#f0f9ff',
                        border: message.type === 'user' ? '1px solid #93c5fd' : '1px solid #bae6fd'
                      }}>
                        <div style={{
                          fontSize:12,
                          fontWeight:600,
                          color: message.type === 'user' ? '#1e40af' : '#0c4a6e',
                          marginBottom:4
                        }}>
                          {message.type === 'user' ? '👤 Você' : '🤖 Tutor IA'} 
                          <span style={{fontWeight:400,marginLeft:8}}>
                            {new Date(message.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                        <div style={{color:'#374151',lineHeight:1.4}}>
                          {message.text}
                        </div>
                        {message.finished && index === conversationHistory.length - 1 && (
                          <div style={{marginTop:4,fontSize:11,color:'#059669',fontWeight:600}}>
                            ✅ Sessão finalizada
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Current prompt (only show if no conversation yet or session active) */}
              
              <textarea 
                id="answer-text" 
                value={answer} 
                onChange={(e)=>setAnswer(e.target.value)} 
                placeholder={conversationHistory.length === 0 ? "Conte o que você estudou sobre este assunto..." : "Digite sua resposta..."}
                style={{width:'100%',minHeight:120,marginTop:10,borderRadius:8,padding:10}} 
              />
              <div style={{display:'flex',gap:8,marginTop:10}}>
                <button className="btn" onClick={sendAnswer} disabled={!currentSession}>Enviar resposta</button>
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
              <label>Visão Geral (contexto para a IA)</label>
              <textarea 
                value={infoModal.subject.overview||''} 
                onChange={(e)=> setInfoModal(s=> Object.assign({}, s, { subject: Object.assign({}, s.subject, { overview: e.target.value }) }))}
                placeholder="Descreva brevemente o que esta matéria aborda, conceitos principais, etc. Isso ajudará a IA a ter contexto melhor."
                rows={3}
              />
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

      {conversationModal.open && (
        <div className="modal-backdrop" onClick={()=>setConversationModal({open:false})}>
          <div className="modal" onClick={(e)=>e.stopPropagation()} style={{width:'70%', maxWidth:600, height:'30%', maxHeight:'50px', overflowY:'auto'}}>
            <h3>Histórico da Conversa</h3>
            <div style={{marginTop: 20, height:'calc(100% - 80px)', overflowY:'auto'}}>
              {conversationHistory.length === 0 ? (
                <p>Nenhuma conversa ainda.</p>
              ) : (
                conversationHistory.map((msg, index) => (
                  <div 
                    key={index} 
                    style={{
                      marginBottom: 15,
                      padding: 12,
                      borderRadius: 8,
                      backgroundColor: msg.type === 'user' ? '#e3f2fd' : '#f5f5f5',
                      border: msg.type === 'user' ? '1px solid #2196f3' : '1px solid #ddd'
                    }}
                  >
                    <div style={{
                      fontSize: 12,
                      color: '#666',
                      marginBottom: 5
                    }}>
                      {msg.type === 'user' ? 'Você' : 'IA'} - {new Date(msg.timestamp).toLocaleTimeString()}
                    </div>
                    <div>{msg.text}</div>
                  </div>
                ))
              )}
            </div>
            <div style={{display:'flex',justifyContent:'flex-end',marginTop:12}}>
              <button className="btn" onClick={()=>setConversationModal({open:false})}>Fechar</button>
            </div>
          </div>
        </div>
      )}

      {/* Confidence Modal */}
      {confidenceModal.open && (
        <div className="modal-backdrop" onClick={()=>setConfidenceModal({open:false, sessionId:null})}>
          <div className="modal" onClick={(e)=>e.stopPropagation()} style={{width:400}}>
            <h3>Como você se sente sobre o conteúdo?</h3>
            <p style={{marginBottom:20,color:'#6b7280'}}>Avalie sua confiança sobre o que acabou de estudar:</p>
            <div style={{display:'flex',flexDirection:'column',gap:12}}>
              {[
                {value: 1, label: '😰 Muito inseguro - Preciso estudar muito mais'},
                {value: 2, label: '😟 Inseguro - Ainda tenho muitas dúvidas'},
                {value: 3, label: '😐 Neutro - Entendo parcialmente'},
                {value: 4, label: '🙂 Confiante - Entendo bem o conteúdo'},
                {value: 5, label: '😎 Muito confiante - Domino completamente'}
              ].map(option => (
                <button 
                  key={option.value}
                  className="btn ghost" 
                  onClick={() => finishSessionWithConfidence(option.value)}
                  style={{
                    padding:'12px',
                    textAlign:'left',
                    border:'2px solid #e5e7eb',
                    borderRadius:8,
                    background:'white',
                    fontSize:14,
                    color:'#374151',
                    cursor:'pointer',
                    transition:'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.background = '#f3f4f6';
                    e.target.style.borderColor = '#d1d5db';
                    e.target.style.color = '#111827';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.background = 'white';
                    e.target.style.borderColor = '#e5e7eb';
                    e.target.style.color = '#374151';
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SubjectCard({ 
  subject, 
  color, 
  activeTab, 
  onTabChange, 
  activities, 
  onAddActivity, 
  onUpdateActivity, 
  onDeleteActivity, 
  sessions,
  onSaveNotes,
  onSaveToMemory,
  onOpenMemory,
  onStartSession,
  onUpdateSubject
}) {
  const tabs = [
    {id: 'info', label: '📝 Info', icon: '📝'},
    {id: 'activities', label: '📋 Atividades', icon: '📋'},
    {id: 'sessions', label: '📊 Sessões', icon: '📊'},
    {id: 'charts', label: '📈 Gráficos', icon: '📈'}
  ];

  const formatDate = (timestamp) => {
    return new Date(timestamp).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDuration = (ms) => {
    const minutes = Math.floor(ms / 60000);
    const hours = Math.floor(minutes / 60);
    if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    }
    return `${minutes}m`;
  };

  return (
    <div className="subject-card" style={{border:`2px solid ${color}20`, borderRadius:12}}>
      {/* Header */}
      <div className="subject-head" style={{padding:12}}>
        <Avatar name={subject.name} color={color} />
        <div style={{flex:1}}>
          <div style={{fontWeight:700}}>{subject.name}</div>
          <div style={{display:'flex',gap:8,alignItems:'center'}}>
            <div className="muted">Tempo estudado: <strong>{subject.studyHours? (Math.round(subject.studyHours*100)/100)+'h' : '—'}</strong></div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{display:'flex',borderBottom:'1px solid #e5e7eb',paddingLeft:12,paddingRight:12}}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            style={{
              padding:'8px 12px',
              border:'none',
              background: activeTab === tab.id ? color : 'transparent',
              color: activeTab === tab.id ? 'white' : '#6b7280',
              fontWeight: activeTab === tab.id ? 600 : 400,
              borderRadius:'4px 4px 0 0',
              cursor:'pointer',
              fontSize:12,
              marginRight:4
            }}
          >
            {tab.icon}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div style={{padding:12}}>
        {activeTab === 'info' && (
          <div>
            <textarea 
              className="note" 
              value={subject.notes||''} 
              onChange={(e) => onUpdateSubject({notes: e.target.value})}
              placeholder="Notas sobre esta matéria..."
              style={{marginBottom:8}}
            />
            <div className="actions" style={{display:'flex',gap:6,flexWrap:'wrap'}}>
              <button className="btn" onClick={() => onSaveNotes(subject.notes||'')} style={{fontSize:12,padding:'4px 8px'}}>Salvar</button>
              <button className="btn ghost" onClick={() => onSaveToMemory(subject.notes||'')} style={{fontSize:12,padding:'4px 8px'}}>→ Memória</button>
              <button className="btn ghost" onClick={onOpenMemory} style={{fontSize:12,padding:'4px 8px'}}>Ver Memória</button>
              <button className="btn ghost" onClick={onStartSession} style={{fontSize:12,padding:'4px 8px'}}>🎯 Iniciar Sessão</button>
            </div>
          </div>
        )}

        {activeTab === 'activities' && (
          <div>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
              <h4 style={{margin:0,fontSize:14}}>Atividades & Provas</h4>
              <button className="btn" onClick={onAddActivity} style={{fontSize:12,padding:'4px 8px'}}>+ Adicionar</button>
            </div>
            
            {activities.length === 0 ? (
              <p style={{color:'#6b7280',fontSize:12,textAlign:'center',padding:20}}>Nenhuma atividade cadastrada</p>
            ) : (
              <div style={{display:'flex',flexDirection:'column',gap:8}}>
                {activities.map(activity => (
                  <div key={activity.id} style={{
                    border:'1px solid #e5e7eb',
                    borderRadius:6,
                    padding:8,
                    background:'#f9fafb'
                  }}>
                    <div style={{display:'flex',gap:8,alignItems:'center',marginBottom:6}}>
                      <input 
                        value={activity.label} 
                        onChange={(e) => onUpdateActivity(activity.id, {label: e.target.value})}
                        placeholder="Nome da atividade"
                        style={{flex:1,fontSize:12,padding:'2px 4px'}}
                      />
                      <select 
                        value={activity.type}
                        onChange={(e) => onUpdateActivity(activity.id, {type: e.target.value})}
                        style={{fontSize:12,padding:'2px 4px'}}
                      >
                        <option value="prova">📝 Prova</option>
                        <option value="trabalho">📄 Trabalho</option>
                        <option value="atividade">✏️ Atividade</option>
                        <option value="projeto">🏗️ Projeto</option>
                      </select>
                      <button 
                        onClick={() => onDeleteActivity(activity.id)}
                        style={{
                          background:'#ef4444',
                          color:'white',
                          border:'none',
                          borderRadius:3,
                          padding:'2px 6px',
                          fontSize:10,
                          cursor:'pointer'
                        }}
                      >
                        ✕
                      </button>
                    </div>
                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6,fontSize:12}}>
                      <div>
                        <label style={{fontSize:10,color:'#6b7280'}}>Data:</label>
                        <input 
                          type="date"
                          value={activity.date}
                          onChange={(e) => onUpdateActivity(activity.id, {date: e.target.value})}
                          style={{width:'100%',fontSize:11}}
                        />
                      </div>
                      <div>
                        <label style={{fontSize:10,color:'#6b7280'}}>Dificuldade (1-10):</label>
                        <input 
                          type="number"
                          min="1"
                          max="10"
                          value={activity.difficulty}
                          onChange={(e) => onUpdateActivity(activity.id, {difficulty: Number(e.target.value)})}
                          style={{width:'100%',fontSize:11}}
                        />
                      </div>
                      <div>
                        <label style={{fontSize:10,color:'#6b7280'}}>Valor:</label>
                        <input 
                          type="number"
                          step="0.1"
                          value={activity.value}
                          onChange={(e) => onUpdateActivity(activity.id, {value: Number(e.target.value)})}
                          style={{width:'100%',fontSize:11}}
                        />
                      </div>
                      <div>
                        <label style={{fontSize:10,color:'#6b7280'}}>Nota obtida:</label>
                        <input 
                          type="number"
                          step="0.1"
                          value={activity.grade}
                          onChange={(e) => onUpdateActivity(activity.id, {grade: e.target.value})}
                          placeholder="0.0"
                          style={{width:'100%',fontSize:11}}
                        />
                      </div>
                    </div>
                    <div style={{marginTop:6}}>
                      <label style={{fontSize:10,color:'#6b7280'}}>Observações:</label>
                      <textarea 
                        value={activity.notes}
                        onChange={(e) => onUpdateActivity(activity.id, {notes: e.target.value})}
                        placeholder="Observações sobre esta atividade..."
                        style={{width:'100%',fontSize:11,minHeight:40,resize:'vertical'}}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'sessions' && (
          <div>
            <h4 style={{margin:0,fontSize:14,marginBottom:12}}>Histórico de Sessões</h4>
            {sessions.length === 0 ? (
              <p style={{color:'#6b7280',fontSize:12,textAlign:'center',padding:20}}>Nenhuma sessão realizada</p>
            ) : (
              <div style={{display:'flex',flexDirection:'column',gap:6}}>
                {sessions.slice().reverse().map(session => (
                  <div key={session.id} style={{
                    border:'1px solid #e5e7eb',
                    borderRadius:6,
                    padding:8,
                    background:'#f9fafb',
                    fontSize:12
                  }}>
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4}}>
                      <div style={{fontWeight:600}}>
                        {formatDate(session.started_at)}
                      </div>
                      <div style={{
                        background: session.confidence >= 4 ? '#10b981' : session.confidence >= 3 ? '#f59e0b' : '#ef4444',
                        color:'white',
                        padding:'2px 6px',
                        borderRadius:12,
                        fontSize:10
                      }}>
                        {session.confidence ? `Confiança: ${session.confidence}/5` : 'Sem avaliação'}
                      </div>
                    </div>
                    <div style={{display:'flex',justifyContent:'space-between',fontSize:11,color:'#6b7280'}}>
                      <span>Duração: {session.finished_at ? formatDuration(session.finished_at - session.started_at) : 'Em andamento'}</span>
                      <span>Persona: {session.persona || 'N/A'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'charts' && (
          <div>
            <h4 style={{margin:0,fontSize:14,marginBottom:12}}>Gráficos Temporais</h4>
            
            {/* Study Time Chart */}
            <div style={{marginBottom:16}}>
              <h5 style={{margin:0,fontSize:12,marginBottom:8,color:'#374151'}}>📊 Tempo de Estudo (Últimos 7 dias)</h5>
              <StudyTimeChart sessions={sessions} />
            </div>

            {/* Session Frequency Chart */}
            <div style={{marginBottom:16}}>
              <h5 style={{margin:0,fontSize:12,marginBottom:8,color:'#374151'}}>📈 Frequência de Sessões</h5>
              <SessionFrequencyChart sessions={sessions} />
            </div>

            {/* Confidence Evolution Chart */}
            <div style={{marginBottom:16}}>
              <h5 style={{margin:0,fontSize:12,marginBottom:8,color:'#374151'}}>🎯 Evolução da Confiança</h5>
              <ConfidenceChart sessions={sessions} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Chart Components
function StudyTimeChart({ sessions }) {
  const last7Days = Array.from({length: 7}, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    return date;
  });

  const dailyStudyTime = last7Days.map(date => {
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);

    const daySessions = sessions.filter(session => {
      const sessionDate = new Date(session.started_at);
      return sessionDate >= dayStart && sessionDate <= dayEnd && session.finished_at;
    });

    const totalTime = daySessions.reduce((total, session) => {
      return total + (session.finished_at - session.started_at);
    }, 0);

    return {
      date: date.toLocaleDateString('pt-BR', { weekday: 'short' }),
      minutes: Math.round(totalTime / 60000)
    };
  });

  const maxMinutes = Math.max(...dailyStudyTime.map(d => d.minutes)) || 60;

  return (
    <div style={{display:'flex',alignItems:'end',gap:4,height:80,padding:8,background:'#f9fafb',borderRadius:6}}>
      {dailyStudyTime.map((day, index) => (
        <div key={index} style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',gap:4}}>
          <div 
            style={{
              width:16,
              height: (day.minutes / maxMinutes) * 60,
              background: day.minutes > 0 ? '#3b82f6' : '#e5e7eb',
              borderRadius:2,
              minHeight:2
            }}
            title={`${day.date}: ${day.minutes}min`}
          />
          <div style={{fontSize:10,color:'#6b7280'}}>{day.date}</div>
        </div>
      ))}
    </div>
  );
}

function SessionFrequencyChart({ sessions }) {
  const last30Days = Array.from({length: 30}, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (29 - i));
    return date;
  });

  const dailySessions = last30Days.map(date => {
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);

    const count = sessions.filter(session => {
      const sessionDate = new Date(session.started_at);
      return sessionDate >= dayStart && sessionDate <= dayEnd;
    }).length;

    return { date, count };
  });

  const maxSessions = Math.max(...dailySessions.map(d => d.count)) || 3;
  const recentDays = dailySessions.slice(-14); // Show last 14 days

  return (
    <div>
      <div style={{display:'flex',alignItems:'end',gap:2,height:60,padding:8,background:'#f9fafb',borderRadius:6,marginBottom:8}}>
        {recentDays.map((day, index) => (
          <div key={index} style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',gap:2}}>
            <div 
              style={{
                width:12,
                height: (day.count / maxSessions) * 40,
                background: day.count > 0 ? '#10b981' : '#e5e7eb',
                borderRadius:1,
                minHeight:2
              }}
              title={`${day.date.toLocaleDateString('pt-BR')}: ${day.count} sessões`}
            />
            {index % 3 === 0 && (
              <div style={{fontSize:8,color:'#6b7280'}}>
                {day.date.getDate()}
              </div>
            )}
          </div>
        ))}
      </div>
      <div style={{fontSize:11,color:'#6b7280',textAlign:'center'}}>
        Total últimos 30 dias: {dailySessions.reduce((sum, day) => sum + day.count, 0)} sessões
      </div>
    </div>
  );
}

function ConfidenceChart({ sessions }) {
  const sessionsWithConfidence = sessions
    .filter(session => session.confidence && session.finished_at)
    .sort((a, b) => a.started_at - b.started_at)
    .slice(-10); // Last 10 sessions with confidence

  if (sessionsWithConfidence.length === 0) {
    return (
      <div style={{padding:20,textAlign:'center',color:'#6b7280',fontSize:12,background:'#f9fafb',borderRadius:6}}>
        Nenhuma sessão com avaliação de confiança ainda
      </div>
    );
  }

  const avgConfidence = sessionsWithConfidence.reduce((sum, s) => sum + s.confidence, 0) / sessionsWithConfidence.length;

  return (
    <div>
      <div style={{display:'flex',alignItems:'end',gap:3,height:60,padding:8,background:'#f9fafb',borderRadius:6,marginBottom:8}}>
        {sessionsWithConfidence.map((session, index) => {
          const height = (session.confidence / 5) * 50;
          const color = session.confidence >= 4 ? '#10b981' : session.confidence >= 3 ? '#f59e0b' : '#ef4444';
          
          return (
            <div key={session.id} style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',gap:2}}>
              <div 
                style={{
                  width:16,
                  height: height,
                  background: color,
                  borderRadius:2,
                  minHeight:4
                }}
                title={`Sessão ${index + 1}: Confiança ${session.confidence}/5`}
              />
              <div style={{fontSize:8,color:'#6b7280'}}>
                {index + 1}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{fontSize:11,color:'#6b7280',textAlign:'center'}}>
        Média de confiança: {avgConfidence.toFixed(1)}/5 
        {avgConfidence >= 4 ? ' 😎' : avgConfidence >= 3 ? ' 🙂' : ' 😐'}
      </div>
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
