import express from 'express';
import mysql from 'mysql2/promise';
import crypto from 'node:crypto';
import 'dotenv/config';
const app=express(); app.use(express.json({limit:'1mb'}));
// const db=mysql.createPool({host:process.env.DB_HOST||'localhost',user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||'',database:'neurolearn',dateStrings:true});

// const db = mysql.createPool({
//     host: process.env.DB_HOST || 'localhost',
//     user: process.env.DB_USER || 'root',
//     password: process.env.DB_PASSWORD || '',
//     database: 'neurolearn',
//     dateStrings: true,
//     allowPublicKeyRetrieval: true
// });
// const db = mysql.createPool({
//     host: process.env.DB_HOST || 'localhost',
//     port: Number(process.env.DB_PORT || 3306),
//     user: process.env.DB_USER || 'root',
//     password: process.env.DB_PASSWORD || '',
//     database: process.env.DB_NAME || 'neurolearn',
//     dateStrings: true
// });

const db = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'neurolearn',
    dateStrings: true
});

const q=async(s,p=[]) => (await db.execute(s,p))[0];
const sessions=new Map(), quizzes=new Map();
const hash=p=>crypto.createHash('sha256').update(p).digest('hex');
const route=(method,path,fn)=>app[method]('/api'+path,async(req,res)=>{try{res.json(await fn(req,res));}catch(e){console.error(e.message);res.status(e.status||500).json({error:e.status?e.message:'Database or server error. Check backend terminal.'});}});
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
await q('CREATE TABLE IF NOT EXISTS web_state (user_id INT PRIMARY KEY, data JSON NOT NULL, FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE)');
await q('CREATE TABLE IF NOT EXISTS exam_targets (user_id INT NOT NULL, subject_id INT NOT NULL, exam_date DATE NOT NULL, PRIMARY KEY(user_id,subject_id), FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE, FOREIGN KEY(subject_id) REFERENCES subjects(id))');
await q('CREATE TABLE IF NOT EXISTS revision_progress (user_id INT NOT NULL, question_id INT NOT NULL, attempts INT NOT NULL, correct_count INT NOT NULL, streak INT NOT NULL, due_date DATE NOT NULL, PRIMARY KEY(user_id,question_id), FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE, FOREIGN KEY(question_id) REFERENCES questions(id) ON DELETE CASCADE)');
await q('CREATE TABLE IF NOT EXISTS study_reminders (id INT AUTO_INCREMENT PRIMARY KEY,user_id INT NOT NULL,title VARCHAR(255) NOT NULL,remind_at DATETIME NOT NULL,delivered BOOLEAN DEFAULT FALSE,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE)');
route('get','/health',async()=>({connected:(await q('SELECT 1 AS ok'))[0].ok===1}));
for(const mode of ['login','signup']) route('post','/'+mode,async({body:b})=>{if(typeof b.password!=='string'||typeof b.email!=='string')fail('Invalid credentials'); const email=b.email.trim().toLowerCase();if(mode==='signup'){if(!b.name?.trim()||!/^\S+@\S+\.\S+$/.test(email)||b.password.length<6)fail('Enter valid details and a password of at least 6 characters');if((await q('SELECT id FROM users WHERE email=?',[email])).length)fail('Email already exists');await q('INSERT INTO users(name,email,password_hash) VALUES(?,?,?)',[b.name,email,hash(b.password)]);}const [user]=await q('SELECT id,name,email FROM users WHERE email=? AND password_hash=?',[email,hash(b.password)]);if(!user)fail('Invalid email or password',401);const token=crypto.randomBytes(32).toString('hex');sessions.set(token,user.id);return {user,token};});
app.use('/api',(req,res,next)=>{req.user=sessions.get(req.headers.authorization?.slice(7));if(!req.user)return res.status(401).json({error:'Please sign in again'});next();});
route('post','/logout',async r=>{sessions.delete(r.headers.authorization?.slice(7));return {ok:true};});
route('get','/state',async r=>{const [row]=await q('SELECT data FROM web_state WHERE user_id=?',[r.user]);return row? (typeof row.data==='string'?JSON.parse(row.data):row.data):null;});
route('put','/state',async r=>{await q('INSERT INTO web_state VALUES(?,?) ON DUPLICATE KEY UPDATE data=VALUES(data)',[r.user,JSON.stringify(r.body)]);return {ok:true};});
route('get','/stats',async r=>{const u=r.user;return q(`SELECT s.id,s.name,e.exam_date,(SELECT COALESCE(AVG(score_percent),0) FROM quiz_attempts WHERE user_id=? AND subject_id=s.id) average,(SELECT COUNT(*) FROM quiz_attempts WHERE user_id=? AND subject_id=s.id) tests,(SELECT score_percent FROM quiz_attempts WHERE user_id=? AND subject_id=s.id ORDER BY taken_at DESC,id DESC LIMIT 1) latest,(SELECT COUNT(*) FROM questions WHERE subject_id=s.id) total,(SELECT COUNT(*) FROM revision_progress p JOIN questions x ON x.id=p.question_id WHERE p.user_id=? AND x.subject_id=s.id) seen,(SELECT COUNT(*) FROM revision_progress p JOIN questions x ON x.id=p.question_id WHERE p.user_id=? AND x.subject_id=s.id AND streak>=2) mastered,(SELECT COUNT(*) FROM revision_progress p JOIN questions x ON x.id=p.question_id WHERE p.user_id=? AND x.subject_id=s.id AND due_date<=CURDATE()) due FROM subjects s LEFT JOIN exam_targets e ON e.subject_id=s.id AND e.user_id=?`,Array(7).fill(u));});
route('post','/exam',async r=>{await q('INSERT INTO exam_targets VALUES(?,?,?) ON DUPLICATE KEY UPDATE exam_date=VALUES(exam_date)',[r.user,r.body.subject,r.body.date]);return {ok:true};});
route('post','/quiz',async r=>{const {mode,subject,count}=r.body;let rows;if(mode==='due'||mode==='mistakes')rows=await q(`SELECT x.* FROM questions x JOIN revision_progress p ON p.question_id=x.id WHERE p.user_id=? AND ${mode==='due'?'p.due_date<=CURDATE()':'p.correct_count<p.attempts'} ORDER BY p.streak,p.due_date,x.id LIMIT 20`,[r.user]);else rows=await q('SELECT * FROM questions WHERE subject_id=? ORDER BY RAND() LIMIT '+Math.max(1,Math.min(100,Math.floor(Number(count)||10))),[subject]);const id=crypto.randomUUID();quizzes.set(id,{owner:r.user,rows,mode,subject});return {id,questions:rows.map(x=>({id:x.id,text:x.question,options:[x.option_a,x.option_b,x.option_c,x.option_d]}))};});
route('post','/submit',async r=>{const a=quizzes.get(r.body.id);if(!a||a.owner!==r.user)fail('Quiz expired');const answers=r.body.answers;if(!Array.isArray(answers)||!answers.length||answers.length>a.rows.length||answers.some(x=>![1,2,3,4].includes(x))||(a.mode==='quiz'&&answers.length!==a.rows.length))fail('Invalid answers');quizzes.delete(r.body.id);const c=await db.getConnection();let score=0,review=[];try{await c.beginTransaction();for(let i=0;i<answers.length;i++){const x=a.rows[i],ok=answers[i]===x.correct_option;score+=Number(ok);const [rows]=await c.execute('SELECT streak FROM revision_progress WHERE user_id=? AND question_id=? FOR UPDATE',[r.user,x.id]);const streak=ok?Math.min(5,(rows[0]?.streak||0)+1):0;await c.execute('INSERT INTO revision_progress VALUES(?,?,1,?,?,DATE_ADD(CURDATE(),INTERVAL ? DAY)) ON DUPLICATE KEY UPDATE attempts=attempts+1,correct_count=correct_count+VALUES(correct_count),streak=VALUES(streak),due_date=VALUES(due_date)',[r.user,x.id,Number(ok),streak,[0,1,3,7,14,30][streak]]);review.push({text:x.question,correct:ok,answer:[x.option_a,x.option_b,x.option_c,x.option_d][x.correct_option-1],explanation:x.explanation});}if(a.mode==='quiz')await c.execute('INSERT INTO quiz_attempts(user_id,subject_id,total_questions,correct_answers,score_percent) VALUES(?,?,?,?,?)',[r.user,a.subject,answers.length,score,100*score/answers.length]);await c.commit();return {score,total:answers.length,review};}catch(e){await c.rollback();throw e;}finally{c.release();}});
route('get','/reminders',async r=>q('SELECT * FROM study_reminders WHERE user_id=? ORDER BY remind_at DESC',[r.user]));
route('post','/reminders',async r=>{if(!r.body.title?.trim()||r.body.title.length>255||!r.body.at)fail('Enter reminder and time');await q('INSERT INTO study_reminders(user_id,title,remind_at) VALUES(?,?,?)',[r.user,r.body.title,r.body.at.replace('T',' ')]);return {ok:true};});
route('delete','/reminders/:id',async r=>{await q('DELETE FROM study_reminders WHERE user_id=? AND id=? AND delivered=0',[r.user,r.params.id]);return {ok:true};});
route('post','/alerts',async r=>{const rows=await q('SELECT id,title FROM study_reminders WHERE user_id=? AND delivered=0 AND remind_at<=NOW()',[r.user]);const alerts=[];for(const x of rows){const result=await q('UPDATE study_reminders SET delivered=1 WHERE id=? AND user_id=? AND delivered=0',[x.id,r.user]);if(result.affectedRows)alerts.push(x.title);}return alerts;});
// app.listen(3001,'127.0.0.1',()=>console.log('MySQL connected; API http://localhost:3001/api/health'));

// const PORT = process.env.PORT || 3001;

// app.listen(PORT, '0.0.0.0', () => {
//     console.log(`Server running on port ${PORT}`);
// });

const PORT = process.env.PORT || 3001;

app.listen(PORT, '0.0.0.0', () => {
    console.log(`MySQL connected; Server running on port ${PORT}`);
});