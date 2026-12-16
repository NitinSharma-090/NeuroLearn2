import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity, BarChart3, BookOpen, CalendarDays, Check, CheckCircle2,
  ChevronRight, Clock3, Flame, GraduationCap, Home, LogOut, Menu,
  Moon, Plus, Search, Settings, Sparkles, Sun, Target, Timer, Trash2,
  TrendingUp, Trophy, X, Zap
} from "lucide-react";
import "./styles.css";
import {api,setToken} from "./api";
import {AdvancedPage, useAlerts} from "./advanced.jsx";

const today = new Date().toISOString().slice(0, 10);

const defaultData = {
  tasks: [
    { id: "t1", title: "Revise Java OOP", subject: "Java", due: today, priority: "High", done: false },
    { id: "t2", title: "Practice 2D matrix questions", subject: "Java", due: today, priority: "Medium", done: false },
    { id: "t3", title: "Review JavaScript closures", subject: "JavaScript", due: today, priority: "Medium", done: true },
    { id: "t4", title: "Read operating systems notes", subject: "Operating Systems", due: today, priority: "Low", done: false }
  ],
  sessions: [
    { id: "s1", title: "Java OOP", subject: "Java", date: today, start: "09:00", duration: 60 },
    { id: "s2", title: "JavaScript DOM", subject: "JavaScript", date: today, start: "11:00", duration: 45 },
    { id: "s3", title: "OS Memory Management", subject: "Operating Systems", date: today, start: "16:00", duration: 60 }
  ],
  subjects: [
    { id: "sub1", name: "Java", color: "purple", progress: 72 },
    { id: "sub2", name: "JavaScript", color: "blue", progress: 58 },
    { id: "sub3", name: "Operating Systems", color: "green", progress: 44 }
  ],
  goals: [
    { id: "g1", title: "Complete Java exam preparation", deadline: "2026-10-05", progress: 72 },
    { id: "g2", title: "Build consistent daily study habit", deadline: "2026-10-15", progress: 45 }
  ],
  studyMinutes: [35, 55, 80, 45, 90, 65, 50]
};

const uid = () => Math.random().toString(36).slice(2, 10);

function read(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function formatDate(value) {
  if (!value) return "";
  return new Date(value + "T00:00:00").toLocaleDateString(undefined, {
    day: "numeric", month: "short", year: "numeric"
  });
}

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [data, setData] = useState(defaultData);
  const [page, setPage] = useState("Dashboard");
  const [dark, setDark] = useState(() => read("neuro_dark", true));
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => { if(currentUser) api('/state','PUT',data).catch(e=>setToast(e.message)); },[data,currentUser]);
  useAlerts(currentUser,data,setToast);
  useEffect(() => {
    write("neuro_dark", dark);
    document.body.className = dark ? "dark" : "light";
  }, [dark]);

  const notify = (message) => {
    setToast(message);
    setTimeout(() => setToast(""), 2200);
  };

  const authenticate=async(mode,body)=>{try{const {user,token}=await api('/'+mode,'POST',body);setToken(token);const saved=await api('/state');setData(saved||{tasks:[],sessions:[],subjects:[{id:'java',name:'Java',color:'purple',progress:0},{id:'dbms',name:'DBMS',color:'blue',progress:0},{id:'fee',name:'Front End Engineering',color:'green',progress:0}],goals:[],studyMinutes:[0,0,0,0,0,0,0]});setCurrentUser(user);setPage('Dashboard');return '';}catch(e){return e.message;}};
  const login=(email,password)=>authenticate('login',{email,password});
  const signup=(name,email,password)=>authenticate('signup',{name,email,password});
  const logout=()=>{api('/logout','POST').catch(()=>{});setToken('');setCurrentUser(null);};
  if (!currentUser) {
    return <AuthScreen onLogin={login} onSignup={signup} />;
  }

  const navigate = (next) => {
    setPage(next);
    setSidebarOpen(false);
  };

  return (
    <div className="app">
      <Sidebar page={page} navigate={navigate} open={sidebarOpen} onClose={() => setSidebarOpen(false)} onLogout={logout} />
      <main className="main">
        <Topbar user={currentUser} page={page} dark={dark} setDark={setDark} onMenu={() => setSidebarOpen(true)} />
        <div className="content">
          {page === "Dashboard" && <Dashboard data={data} user={currentUser} navigate={navigate} />}
          {page === "Planner" && <Planner data={data} setData={setData} notify={notify} />}
          {page === "Tasks" && <Tasks data={data} setData={setData} notify={notify} />}
          {page === "Subjects" && <Subjects data={data} setData={setData} notify={notify} />}
          {page === "Analytics" && <Analytics data={data} />}
          {page === "Goals" && <Goals data={data} setData={setData} notify={notify} />}
          {page === "Focus Timer" && <FocusTimer notify={notify} />}
          <AdvancedPage key={page} page={page} data={data} setData={setData} />
        </div>
      </main>
      {toast && <div className="toast"><CheckCircle2 size={18} /> {toast}</div>}
    </div>
  );
}

function AuthScreen({ onLogin, onSignup }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    const result = await (mode === "login"
      ? onLogin(email, password)
      : onSignup(name, email, password));
    if (result) setError(result);
  };

  return (
    <div className="auth-page">
      <div className="auth-glow glow-one" />
      <div className="auth-glow glow-two" />
      <div className="auth-card">
        <div className="brand-center">
          <div className="brand-mark"><BrainIcon /></div>
          <div>
            <h1>Neuro<span>Learn</span></h1>
            <p>Study smarter. Learn deeper.</p>
          </div>
        </div>
        <div className="auth-tabs">
          <button className={mode === "login" ? "active" : ""} onClick={() => { setMode("login"); setError(""); }}>Sign In</button>
          <button className={mode === "signup" ? "active" : ""} onClick={() => { setMode("signup"); setError(""); }}>Sign Up</button>
        </div>
        <form onSubmit={submit} className="auth-form">
          {mode === "signup" && (
            <label>Name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" /></label>
          )}
          <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>
          <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimum 6 characters" /></label>
          {error && <div className="error">{error}</div>}
          <button className="primary full" type="submit">
            {mode === "login" ? "Sign In" : "Create Account"} <ChevronRight size={18} />
          </button>
        </form>
        <p className="demo-note">Authentication uses the MySQL database.</p>
      </div>
    </div>
  );
}

function BrainIcon() {
  return <Sparkles size={27} />;
}

const navItems = [
  ["Dashboard", Home],
  ["Planner", CalendarDays],
  ["Tasks", CheckSquareIcon],
  ["Subjects", BookOpen],
  ["Analytics", BarChart3],
  ["Goals", Target],
  ["Focus Timer", Timer], ["Quiz", Trophy], ["Smart Planner", Sparkles], ["Smart Revision", BookOpen], ["Exam Readiness", Target], ["Reminders", Clock3]
];

function CheckSquareIcon(props) {
  return <CheckCircle2 {...props} />;
}

function Sidebar({ page, navigate, open, onClose, onLogout }) {
  return (
    <aside className={`sidebar ${open ? "open" : ""}`}>
      <div className="sidebar-brand">
        <div className="brand-mark small"><BrainIcon /></div>
        <div><strong>Neuro<span>Learn</span></strong><small>Smart Study Planner</small></div>
        <button className="mobile-close" onClick={onClose}><X size={20} /></button>
      </div>
      <div className="nav-label">WORKSPACE</div>
      <nav>
        {navItems.map(([name, Icon]) => (
          <button key={name} className={`nav-item ${page === name ? "active" : ""}`} onClick={() => navigate(name)}>
            <Icon size={19} /><span>{name}</span>
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="tip">
          <Sparkles size={18} />
          <div><strong>Study tip</strong><p>Short focused sessions beat long distracted ones.</p></div>
        </div>
        <button className="nav-item logout" onClick={onLogout}><LogOut size={19} /><span>Log Out</span></button>
      </div>
    </aside>
  );
}

function Topbar({ user, page, dark, setDark, onMenu }) {
  return (
    <header className="topbar">
      <button className="menu-btn" onClick={onMenu}><Menu size={21} /></button>
      <div>
        <div className="breadcrumb">Workspace / {page}</div>
        <h2>{page}</h2>
      </div>
      <div className="top-actions">
        <button className="icon-btn" onClick={() => setDark(!dark)} title="Toggle theme">{dark ? <Sun size={19} /> : <Moon size={19} />}</button>
        <div className="profile"><div className="avatar">{user.name.charAt(0).toUpperCase()}</div><div><strong>{user.name}</strong><span>Student</span></div></div>
      </div>
    </header>
  );
}

function Dashboard({ data, user, navigate }) {
  const done = data.tasks.filter(t => t.done).length;
  const taskRate = data.tasks.length ? Math.round(done / data.tasks.length * 100) : 0;
  const totalMinutes = data.studyMinutes.reduce((a, b) => a + b, 0);
  const todaySessions = data.sessions.filter(s => s.date === today);

  return (
    <>
      <section className="hero-card">
        <div>
          <span className="eyebrow"><Sparkles size={14} /> PERSONALIZED LEARNING</span>
          <h1>Good morning, {user.name.split(" ")[0]}! 👋</h1>
          <p>Let's turn today's study time into real progress.</p>
          <button className="primary" onClick={() => navigate("Planner")}>Plan a session <ChevronRight size={17} /></button>
        </div>
        <div className="hero-art"><div className="orb"><BrainIcon /></div><div className="orbit o1"/><div className="orbit o2"/></div>
      </section>

      <div className="stats-grid">
        <Stat icon={<Clock3 />} label="Study Time" value={`${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`} sub="This week" />
        <Stat icon={<CheckCircle2 />} label="Tasks Done" value={`${done}/${data.tasks.length}`} sub={`${taskRate}% completion`} />
        <Stat icon={<Flame />} label="Study Streak" value="7 days" sub="Keep it going!" />
        <Stat icon={<Trophy />} label="Focus Score" value="86" sub="+12% this week" />
      </div>

      <div className="section-grid">
        <Panel title="Today's schedule" action="View planner" onAction={() => navigate("Planner")}>
          {todaySessions.length ? todaySessions.map(s => <SessionRow key={s.id} session={s} />) : <Empty text="No study sessions today." />}
        </Panel>
        <Panel title="Task progress" action="View tasks" onAction={() => navigate("Tasks")}>
          <div className="big-progress"><div className="progress-ring">{taskRate}%</div><div><strong>{done} tasks completed</strong><p>You're making solid progress today.</p></div></div>
          <Progress value={taskRate} />
        </Panel>
      </div>

      <Panel title="Subjects at a glance" action="Manage subjects" onAction={() => navigate("Subjects")}>
        <div className="subject-list">
          {data.subjects.map(s => <SubjectProgress key={s.id} subject={s} />)}
        </div>
      </Panel>
    </>
  );
}

function Stat({ icon, label, value, sub }) {
  return <div className="stat-card"><div className="stat-icon">{icon}</div><div><span>{label}</span><strong>{value}</strong><small>{sub}</small></div></div>;
}

function Panel({ title, action, onAction, children }) {
  return <section className="panel"><div className="panel-head"><h3>{title}</h3>{action && <button className="text-btn" onClick={onAction}>{action} <ChevronRight size={15}/></button>}</div>{children}</section>;
}

function SessionRow({ session }) {
  return <div className="session-row"><div className="time">{session.start}</div><div className="session-dot"/><div className="session-info"><strong>{session.title}</strong><span>{session.subject} · {session.duration} min</span></div></div>;
}

function SubjectProgress({ subject }) {
  return <div className="subject-progress"><div className={`subject-dot ${subject.color}`}/><div className="subject-name"><strong>{subject.name}</strong><span>{subject.progress}% complete</span></div><Progress value={subject.progress}/><strong>{subject.progress}%</strong></div>;
}

function Progress({ value }) {
  return <div className="progress"><div style={{ width: `${Math.min(100, Math.max(0, value))}%` }}/></div>;
}

function Planner({ data, setData, notify }) {
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ title: "", subject: data.subjects[0]?.name || "", date: today, start: "18:00", duration: 60 });

  const add = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setData(d => ({ ...d, sessions: [...d.sessions, { ...form, id: uid(), duration: Number(form.duration) }] }));
    setShow(false);
    setForm({ title: "", subject: data.subjects[0]?.name || "", date: today, start: "18:00", duration: 60 });
    notify("Study session added!");
  };

  const sorted = [...data.sessions].sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`));

  return <>
    <PageIntro title="Study Planner" text="Build a realistic schedule and protect your focus time." button="Add session" onClick={() => setShow(true)} />
    <div className="calendar-list">
      {sorted.map(s => <div className="schedule-card" key={s.id}><div className="date-box"><strong>{new Date(s.date + "T00:00:00").toLocaleDateString(undefined,{day:"2-digit"})}</strong><span>{new Date(s.date + "T00:00:00").toLocaleDateString(undefined,{month:"short"})}</span></div><div className="schedule-main"><div><span className="pill">{s.subject}</span><h3>{s.title}</h3><p><Clock3 size={15}/> {s.start} · {s.duration} minutes</p></div><button className="icon-btn danger" onClick={() => {setData(d=>({...d,sessions:d.sessions.filter(x=>x.id!==s.id)}));notify("Session deleted.");}}><Trash2 size={18}/></button></div></div>)}
    </div>
    {show && <Modal title="Add study session" onClose={() => setShow(false)}><form className="form-grid" onSubmit={add}><label>Session title<input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. Java practice"/></label><label>Subject<select value={form.subject} onChange={e=>setForm({...form,subject:e.target.value})}>{data.subjects.map(s=><option key={s.id}>{s.name}</option>)}</select></label><label>Date<input type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></label><label>Start time<input type="time" value={form.start} onChange={e=>setForm({...form,start:e.target.value})}/></label><label>Duration (minutes)<input type="number" min="15" step="15" value={form.duration} onChange={e=>setForm({...form,duration:e.target.value})}/></label><button className="primary full" type="submit">Add session</button></form></Modal>}
  </>;
}

function Tasks({ data, setData, notify }) {
  const [show, setShow] = useState(false);
  const [filter, setFilter] = useState("All");
  const [form, setForm] = useState({ title:"", subject:data.subjects[0]?.name||"", due:today, priority:"Medium" });
  const visible = data.tasks.filter(t => filter==="All" || (filter==="Completed" ? t.done : !t.done));

  const add = e => { e.preventDefault(); if(!form.title.trim())return; setData(d=>({...d,tasks:[...d.tasks,{...form,id:uid(),done:false}]})); setShow(false); notify("Task added!"); setForm({title:"",subject:data.subjects[0]?.name||"",due:today,priority:"Medium"}); };

  return <>
    <PageIntro title="Tasks" text="Keep assignments, revision and practice under control." button="Add task" onClick={()=>setShow(true)}/>
    <div className="filter-row">{["All","Active","Completed"].map(f=><button key={f} className={filter===f?"filter active":"filter"} onClick={()=>setFilter(f)}>{f}</button>)}</div>
    <div className="task-list">
      {visible.map(t=><div className={`task-card ${t.done?"completed":""}`} key={t.id}><button className={`check ${t.done?"done":""}`} onClick={()=>setData(d=>({...d,tasks:d.tasks.map(x=>x.id===t.id?{...x,done:!x.done}:x)}))}>{t.done&&<Check size={15}/>}</button><div className="task-main"><strong>{t.title}</strong><span>{t.subject} · Due {formatDate(t.due)}</span></div><span className={`priority ${t.priority.toLowerCase()}`}>{t.priority}</span><button className="icon-btn danger" onClick={()=>{setData(d=>({...d,tasks:d.tasks.filter(x=>x.id!==t.id)}));notify("Task deleted.");}}><Trash2 size={17}/></button></div>)}
      {!visible.length && <Empty text="No tasks in this view."/>}
    </div>
    {show && <Modal title="Add task" onClose={()=>setShow(false)}><form className="form-grid" onSubmit={add}><label>Task<input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="What do you need to do?"/></label><label>Subject<select value={form.subject} onChange={e=>setForm({...form,subject:e.target.value})}>{data.subjects.map(s=><option key={s.id}>{s.name}</option>)}</select></label><label>Due date<input type="date" value={form.due} onChange={e=>setForm({...form,due:e.target.value})}/></label><label>Priority<select value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}><option>Low</option><option>Medium</option><option>High</option></select></label><button className="primary full" type="submit">Add task</button></form></Modal>}
  </>;
}

function Subjects({ data, setData, notify }) {
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({name:"",progress:0,color:"blue"});

  const add=e=>{e.preventDefault();if(!form.name.trim())return;setData(d=>({...d,subjects:[...d.subjects,{...form,id:uid(),progress:Number(form.progress)}]}));setShow(false);setForm({name:"",progress:0,color:"blue"});notify("Subject added!");};

  return <>
    <PageIntro title="Subjects" text="Track how far you've progressed in every subject." button="Add subject" onClick={()=>setShow(true)}/>
    <div className="subject-grid">
      {data.subjects.map(s=><div className="subject-card" key={s.id}><div className="subject-card-top"><div className={`subject-icon ${s.color}`}><BookOpen size={21}/></div><button className="icon-btn danger" onClick={()=>{setData(d=>({...d,subjects:d.subjects.filter(x=>x.id!==s.id)}));notify("Subject removed.");}}><Trash2 size={17}/></button></div><h3>{s.name}</h3><div className="subject-percent">{s.progress}%</div><Progress value={s.progress}/><input className="range" type="range" min="0" max="100" value={s.progress} onChange={e=>setData(d=>({...d,subjects:d.subjects.map(x=>x.id===s.id?{...x,progress:Number(e.target.value)}:x)}))}/><span className="muted">Drag slider to update progress</span></div>)}
    </div>
    {show && <Modal title="Add subject" onClose={()=>setShow(false)}><form className="form-grid" onSubmit={add}><label>Subject name<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="e.g. Computer Networks"/></label><label>Starting progress (%)<input type="number" min="0" max="100" value={form.progress} onChange={e=>setForm({...form,progress:e.target.value})}/></label><label>Theme<select value={form.color} onChange={e=>setForm({...form,color:e.target.value})}><option value="blue">Blue</option><option value="purple">Purple</option><option value="green">Green</option><option value="orange">Orange</option></select></label><button className="primary full" type="submit">Add subject</button></form></Modal>}
  </>;
}

function Goals({ data, setData, notify }) {
  const [show, setShow] = useState(false);
  const [title,setTitle]=useState("");
  const [deadline,setDeadline]=useState("");

  const add=e=>{e.preventDefault();if(!title.trim())return;setData(d=>({...d,goals:[...d.goals,{id:uid(),title,deadline,progress:0}]}));setTitle("");setDeadline("");setShow(false);notify("Goal created!");};

  return <>
    <PageIntro title="Goals" text="Turn big ambitions into measurable milestones." button="Create goal" onClick={()=>setShow(true)}/>
    <div className="goal-list">
      {data.goals.map(g=><div className="goal-card" key={g.id}><div className="goal-icon"><Target size={21}/></div><div className="goal-content"><div className="goal-title"><div><h3>{g.title}</h3><span>Deadline: {formatDate(g.deadline)}</span></div><strong>{g.progress}%</strong></div><Progress value={g.progress}/><input className="range" type="range" min="0" max="100" value={g.progress} onChange={e=>setData(d=>({...d,goals:d.goals.map(x=>x.id===g.id?{...x,progress:Number(e.target.value)}:x)}))}/></div><button className="icon-btn danger" onClick={()=>{setData(d=>({...d,goals:d.goals.filter(x=>x.id!==g.id)}));notify("Goal deleted.");}}><Trash2 size={17}/></button></div>)}
    </div>
    {show&&<Modal title="Create goal" onClose={()=>setShow(false)}><form className="form-grid" onSubmit={add}><label>Goal title<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Score 90% in Java"/></label><label>Deadline<input type="date" value={deadline} onChange={e=>setDeadline(e.target.value)}/></label><button className="primary full" type="submit">Create goal</button></form></Modal>}
  </>;
}

function Analytics({ data }) {
  const max = Math.max(...data.studyMinutes, 1);
  const total = data.studyMinutes.reduce((a,b)=>a+b,0);
  const avg = Math.round(total/data.studyMinutes.length);
  return <>
    <PageIntro title="Analytics" text="See your study patterns and progress at a glance." />
    <div className="stats-grid"><Stat icon={<Clock3/>} label="Weekly study" value={`${Math.floor(total/60)}h ${total%60}m`} sub="Total focused time"/><Stat icon={<TrendingUp/>} label="Daily average" value={`${avg}m`} sub="Per day"/><Stat icon={<Activity/>} label="Best day" value={`${Math.max(...data.studyMinutes)}m`} sub="Focused study"/><Stat icon={<Zap/>} label="Efficiency" value={`${data.tasks.length?Math.round(100*data.tasks.filter(t=>t.done).length/data.tasks.length):0}%`} sub="Task completion"/></div>
    <Panel title="Study time — last 7 days"><div className="chart">{data.studyMinutes.map((m,i)=><div className="bar-col" key={i}><div className="bar-value">{m}m</div><div className="bar-track"><div className="bar" style={{height:`${m/max*100}%`}}/></div><span>{["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][i]}</span></div>)}</div></Panel>
    <Panel title="Subject progress"><div className="analytics-subjects">{data.subjects.map(s=><div key={s.id}><div className="analytics-label"><span>{s.name}</span><strong>{s.progress}%</strong></div><Progress value={s.progress}/></div>)}</div></Panel>
  </>;
}

function FocusTimer({ notify }) {
  const [minutes,setMinutes]=useState(25);
  const [seconds,setSeconds]=useState(0);
  const [running,setRunning]=useState(false);
  const [mode,setMode]=useState("Focus");

  useEffect(()=>{
    if(!running)return;
    const id=setInterval(()=>{
      setSeconds(s=>{
        if(s>0)return s-1;
        if(minutes>0){setMinutes(m=>m-1);return 59;}
        setRunning(false);notify(`${mode} session complete!`);return 0;
      });
    },1000);
    return()=>clearInterval(id);
  },[running,minutes,mode,notify]);

  const selectMode=(m,mins)=>{setMode(m);setMinutes(mins);setSeconds(0);setRunning(false);};
  const display=`${String(minutes).padStart(2,"0")}:${String(seconds).padStart(2,"0")}`;

  return <>
    <PageIntro title="Focus Timer" text="Use focused intervals to study without distractions." />
    <div className="timer-card"><div className="timer-tabs"><button className={mode==="Focus"?"active":""} onClick={()=>selectMode("Focus",25)}>Focus 25</button><button className={mode==="Short Break"?"active":""} onClick={()=>selectMode("Short Break",5)}>Short Break 5</button><button className={mode==="Long Break"?"active":""} onClick={()=>selectMode("Long Break",15)}>Long Break 15</button></div><div className="timer-circle"><div><Timer size={26}/><strong>{display}</strong><span>{mode}</span></div></div><div className="timer-actions"><button className="secondary" onClick={()=>{setMinutes(25);setSeconds(0);setRunning(false);}}>Reset</button><button className="primary timer-start" onClick={()=>setRunning(!running)}>{running?"Pause":"Start Focus"}</button></div><p className="timer-tip"><Sparkles size={16}/> Tip: Put your phone away and choose one clear task before starting.</p></div>
  </>;
}

function PageIntro({ title, text, button, onClick }) {
  return <div className="page-intro"><div><span className="eyebrow">NEUROLEARN WORKSPACE</span><h1>{title}</h1><p>{text}</p></div>{button&&<button className="primary" onClick={onClick}><Plus size={17}/>{button}</button>}</div>;
}

function Modal({ title, onClose, children }) {
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><div className="modal"><div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose}><X size={19}/></button></div>{children}</div></div>;
}

function Empty({text}) {
  return <div className="empty"><Search size={22}/><span>{text}</span></div>;
}

createRoot(document.getElementById("root")).render(<App />);
