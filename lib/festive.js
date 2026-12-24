'use strict';
const crypto=require('node:crypto'),D=require('./domain'),S=require('./store'),G=require('./gallery');
const demo=[],KINDS=['gratitude','memory','poll','vote','celebration','capsule','hug','game','couplequiz','challenge','claim','approval','prize','santa','tree','galleryComment','galleryHeart'];
const games={
 trivia:{name:'Christmas Brain Battle',questions:[
 ['Which country is credited with popularising the decorated Christmas tree?',['Germany','Kenya','Brazil','Japan'],0],
 ['What colour is Rudolph’s famous nose?',['Blue','Red','Gold','Green'],1],
 ['What is Boxing Day’s date?',['24 December','25 December','26 December','31 December'],2],
 ['What do we traditionally count down to on New Year’s Eve?',['Noon','Midnight','Sunrise','Lunch'],1],
 ['How many days are in the classic Twelve Days of Christmas?',['7','10','12','25'],2]]},
 kenya:{name:'Kenyan Christmas Showdown',questions:[
 ['What is a chapati best described as?',['A flatbread','A drink','A fruit','A dance'],0],
 ['What does “sherehe” mean?',['A meeting','A celebration','A school','A road'],1],
 ['Which Kenyan coastal city is famous for Old Town?',['Eldoret','Nakuru','Mombasa','Nyeri'],2],
 ['What do you call roasted meat in Kiswahili?',['Sukuma wiki','Nyama choma','Ugali','Mandazi'],1],
 ['Which greeting means “Merry Christmas” in Kiswahili?',['Habari za asubuhi','Karibu sana','Krismasi njema','Lala salama'],2]]},
 emoji:{name:'Decode the Emoji',questions:[
 ['🎅🎁🏠',['Santa delivering gifts','A birthday party','A picnic','A bus ride'],0],
 ['🕛🎆🥳',['Christmas lunch','New Year countdown','A rainy day','Football'],1],
 ['☕🍫❄️',['Mango juice','Chips','Hot chocolate','Ice cream'],2],
 ['🎄⭐🎀',['A car','Decorating the tree','A wedding','A school trip'],1],
 ['🦌🔴👃',['A lion','A giraffe','Rudolph','A snowman'],2]]}
};
games.love={name:'Love & Laughs Quiz',couple:true,questions:[['Which is the best example of active listening?',['Check your phone','Repeat what you understood','Change the subject','Interrupt'],1],['What does “ILY” usually stand for?',['I love you','I lost yesterday','I like yoghurt','I love yams'],0],['Which is a thoughtful surprise?',['Ignore them','Hide their keys','Remember something they mentioned','Steal their dessert'],2],['What is a fun way to handle a silly disagreement?',['Keep score forever','Listen and laugh together if both agree','Never talk','Send a formal notice'],1],['What is a virtual hug?',['A Wi-Fi update','A secret password','A digital gesture of affection','An app crash'],2]]};
games.riddles={name:'Riddle Me This!',questions:[['What has keys but cannot open a door?',['A piano','A car','A lock','A map'],0],['What gets wetter as it dries?',['A kettle','A towel','A cloud','A shoe'],1],['What has hands but cannot clap?',['A cow','A cup','A clock','A tree'],2],['What has a neck but no head?',['A bottle','A chair','A hat','A plate'],0],['What can travel around the world while staying in one corner?',['A bicycle','A postage stamp','A suitcase','A phone'],1]]};
games.logic={name:'Quick Logic Showdown',questions:[['Complete the pattern: 2, 4, 8, 16, …',['18','24','32','36'],2],['There are four apples. You take two. How many do you have?',['2','4','1','0'],0],['Which is heavier: 1 kg of feathers or 1 kg of rocks?',['Feathers','Rocks','Same weight','Depends on colour'],2],['A dozen mandazi cost KES 120. One costs?',['KES 5','KES 10','KES 12','KES 20'],1],['Which number is missing? 3, 6, 9, __, 15',['10','11','12','14'],2]]};
games.africa={name:'Africa Explorer',questions:[['Which ocean borders Kenya?',['Pacific','Indian','Atlantic','Arctic'],1],['Which mountain is in Tanzania?',['Kilimanjaro','Everest','Fuji','Elgon'],0],['Which Egyptian river flows north?',['Congo','Tana','Nile','Zambezi'],2],['Which continent contains the Sahara?',['Asia','Australia','Africa','Europe'],2],['Which animal is known for its stripes?',['Elephant','Zebra','Hippo','Giraffe'],1]]};
games.memories={name:'Family Photo Detective',family:true,questions:[['What vehicle appears in the sand-dune photographs?',['A bicycle','A quad bike','A train','A canoe'],1],['What fruit appears in several tropical snapshots?',['Coconut','Pineapple','Mango','Orange'],0],['What does the sign in one of the photographs say?',['I love Nairobi','I love Kisumu','I love Mambrui','I love Nakuru'],2],['Where did the large group pose indoors?',['On a stairway','In a lift','On a bus','In a pool'],0],['What colour is the tall tower in the group photograph?',['Red','Blue','White','Purple'],2]]};
games.scramble={name:'Festive Word Scramble',mode:'word',questions:[['T A P A C H I','chapati'],['S T I R H C M A S','christmas'],['M I L Y F A','family'],['Y A M N A','nyama'],['R I T G A T U D E','gratitude']]};
games.pairs={name:'Memory Match',mode:'pairs',total:5};
const gameAllowed=(g,s)=>g&&(s==='couple'?!g.family:!g.couple);
function board(u,s){const symbols=['🎁','⭐','🎄','🥥','❤️','🎁','⭐','🎄','🥥','❤️'];const digest=crypto.createHash('sha256').update(u.id+':'+s+':'+year()+':pairs').digest();for(let i=symbols.length-1;i>0;i--){const j=digest[i]%(i+1);[symbols[i],symbols[j]]=[symbols[j],symbols[i]]}return symbols}
const matchQuestions=[
 ['Our ideal date?',['Nyama choma & laughter','Movie night','Road trip','Cooking together']],
 ['Who usually says “I’m almost ready”?',['Alexander','Lilian','Both','Neither']],
 ['Our Christmas snack?',['Chapati','Cake','Mandazi','Chocolate']],
 ['Best way to spend Sunday?',['Sleep in','Adventure','Visit family','Watch movies']],
 ['Who is more likely to laugh at their own joke?',['Alexander','Lilian','Both','Neither']],
 ['Our dream gift?',['Quality time','Travel','A surprise meal','An adventure']]
];
const wheel=['Do your best impression of a dramatic Kenyan auntie.','Invent a ridiculous Christmas carol title (no singing required).','Give someone a compliment in your funniest voice.','Take a silly festive selfie.','Explain chapati to an alien in 20 seconds.','Tell everyone your funniest holiday memory.','Do a 10-second Christmas dance.','Make a dramatic acceptance speech for Best Ugali Eater.','Say three kind things about another player.','Make up a new family nickname for yourself.'];
const year=()=>Number(new Date(Date.now()+3*3600000).toISOString().slice(0,4));
const day=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(s||'')||!Number.isFinite(Date.parse(s+'T00:00:00Z'))||new Date(s+'T00:00:00Z').toISOString().slice(0,10)!==s)throw new D.AppError('Choose a valid date.');return s};
const futureUnlock=()=>((year()+1)+'-12-25T00:00:00+03:00');
const check=(ok,msg='Choose a valid option.',status=400)=>{if(!ok)throw new D.AppError(msg,status)};
const scopeMembers=async(u,s)=>(await S.members(u)).filter(x=>x.active&&D.canRoom(x,s));
async function rows(scope){return S.mode()==='demo'?demo.filter(r=>r.scope===scope).slice().reverse():await S.rest('holly_festive?select=id,scope,kind,author,slot,payload,created_at&scope=eq.'+scope+'&order=created_at.desc,id.desc&limit=1000')}
async function add(u,scope,kind,payload,slot=null,photo=null){
 const r={id:crypto.randomUUID(),scope,kind,author:u.id,slot,payload,photo,created_at:new Date().toISOString()};
 if(S.mode()==='demo'){if(slot&&demo.some(x=>x.scope===scope&&x.kind===kind&&x.author===u.id&&x.slot===slot))throw new D.AppError('You have already submitted this.',409);demo.push(r)}
 else{try{await S.rest('holly_festive',{method:'POST',body:r,prefer:'return=minimal'})}catch(e){if(e.code==='CONFLICT')throw new D.AppError('You have already submitted this.',409);throw e}}
 return {ok:true,id:r.id};
}
function answers(q,a){check(Array.isArray(a)&&a.length===q.length&&a.every((x,i)=>Number.isInteger(x)&&x>=0&&x<q[i][1].length),'Answer every question.');return a}
function publicGame(g,u,s){if(g.mode==='pairs')return {name:g.name,mode:'pairs',board:board(u,s),total:5};if(g.mode==='word')return {name:g.name,mode:'word',questions:g.questions.map(([q])=>[q]),total:g.questions.length};return {name:g.name,mode:'quiz',questions:g.questions.map(([q,o])=>[q,o]),total:g.questions.length}}
function get(rs,id,kind){D.uuid(id);let r=rs.find(x=>x.id===id&&x.kind===kind);check(r,'This item is unavailable.',404);return r}
async function state(u,s){
 D.room(u,s);const rs=await rows(s),members=await scopeMembers(u,s),names=Object.fromEntries(members.map(m=>[m.id,m.display_name]));
 const active=new Set(members.map(m=>m.id)),points={},gameBest={},gameResults={},claims=rs.filter(r=>r.kind==='claim'),approved=rs.filter(r=>r.kind==='approval');
 const score=(id,n)=>{if(active.has(id))points[id]=(points[id]||0)+n};
 for(const r of rs.filter(r=>r.kind==='game'&&r.payload.year===year()&&active.has(r.author))){score(r.author,r.payload.score);(gameBest[r.payload.game]||=[]).push({id:r.author,name:names[r.author]||'Former member',score:r.payload.score});if(r.author===u.id)gameResults[r.payload.game]={score:r.payload.score,total:r.payload.total}}
 for(const r of approved){const c=claims.find(x=>x.id===r.payload.claim);if(c&&r.payload.year===year())score(c.author,3)}
 const wins={};for(const entries of Object.values(gameBest)){const high=Math.max(...entries.map(e=>e.score));if(high>0)for(const entry of entries.filter(e=>e.score===high))wins[entry.id]=(wins[entry.id]||0)+1;}
 const standings=members.map(m=>({id:m.id,name:m.display_name,score:points[m.id]||0,wins:wins[m.id]||0})).sort((a,b)=>b.wins-a.wins||b.score-a.score||a.name.localeCompare(b.name));
 let quizzes=rs.filter(r=>r.kind==='couplequiz'&&r.payload.year===year()&&active.has(r.author));let quiz={submitted:quizzes.some(r=>r.author===u.id),ready:quizzes.length===2};if(quiz.ready){quiz.matches=quizzes[0].payload.answers.filter((x,i)=>x===quizzes[1].payload.answers[i]).length;quiz.total=matchQuestions.length;quiz.results=quizzes.map(r=>({name:names[r.author],answers:r.payload.answers}))}
 const visible=rs.flatMap(r=>{
  const v={id:r.id,kind:r.kind,author:r.author,name:names[r.author]||'Former member',created_at:r.created_at,slot:r.slot};
  if(['game','couplequiz','vote','approval'].includes(r.kind))return [];
  if(r.kind==='santa'){const a=r.payload.assignments.find(x=>x.giver===u.id);return [{...v,payload:{year:r.payload.year,participants:r.payload.assignments.length,recipient:a?names[a.receiver]||'Former member':null}}]}
  if(r.kind==='capsule'){return [{...v,payload:{unlock:r.payload.unlock,locked:Date.parse(r.payload.unlock)>Date.now(),text:Date.parse(r.payload.unlock)<=Date.now()?r.payload.text:null}}]}
  if(r.kind==='poll'){const votes=rs.filter(x=>x.kind==='vote'&&x.payload.poll===r.id),counts=r.payload.options.map((_,i)=>votes.filter(x=>x.payload.choice===i).length);return [{...v,payload:{...r.payload,counts,myVote:votes.find(x=>x.author===u.id)?.payload.choice??null}}]}
  if(r.kind==='claim')return [{...v,payload:{...r.payload,approved:approved.some(a=>a.payload.claim===r.id)}}];
  return [{...v,payload:r.payload}];
 });
 return {items:visible,members,games:Object.fromEntries(Object.entries(games).filter(([id,g])=>gameAllowed(g,s)).map(([id,g])=>[id,publicGame(g,u,s)])),gameResults,gameBest,standings,quiz,matchQuestions,year:year(),wheel,scope:s};
}
async function write(u,b){
 const s=D.room(u,b.scope),k=String(b.kind),p=b.payload||{};check(KINDS.includes(k));check(p&&typeof p==='object'&&!Array.isArray(p));let payload={},slot=null,photo=null;
 const rs=await rows(s);const members=await scopeMembers(u,s),ids=new Set(members.map(m=>m.id));
 if(k==='gratitude')payload={text:D.text(p.text,500)};
 else if(k==='memory'){const v=String(p.photo||'');check(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v)&&v.length<=320000,'Choose a smaller JPEG photo (the app compresses it).');const raw=Buffer.from(v.split(',')[1],'base64');check(raw.length>=4&&raw[0]===255&&raw[1]===216&&raw[raw.length-2]===255&&raw[raw.length-1]===217,'Invalid JPEG file.');photo=v;payload={caption:D.text(p.caption||'A little Christmas memory',220),hasPhoto:true}}
 else if(k==='galleryComment'||k==='galleryHeart'){const key=String(p.photoId||'');check(G.exists(s,key)||rs.some(r=>r.kind==='memory'&&r.id===key),'Memory unavailable.',404);if(k==='galleryComment')payload={photoId:key,text:D.text(p.text,350)};else{payload={photoId:key};slot=key}}
 else if(k==='poll'){check(Array.isArray(p.options)&&p.options.length>=2&&p.options.length<=6,'Enter 2–6 options.');const opts=p.options.map(x=>D.text(x,80));check(new Set(opts.map(x=>x.toLowerCase())).size===opts.length,'Use different options.');payload={question:D.text(p.question,180),options:opts}}
 else if(k==='vote'){const r=get(rs,p.poll,'poll');check(Number.isInteger(p.choice)&&p.choice>=0&&p.choice<r.payload.options.length);payload={poll:r.id,choice:p.choice};slot=r.id}
 else if(k==='celebration'){payload={name:D.text(p.name,70),date:day(p.date),type: ['Birthday','Anniversary','Other'].includes(p.type)?p.type:'Other'}}
 else if(k==='capsule'){payload={text:D.text(p.text,1000),unlock:futureUnlock()}}
 else if(k==='hug'){check(['hug','kiss','cheer'].includes(p.type),'Pick a surprise.');check(s==='couple'||p.type!=='kiss','Kisses are reserved for your couple room.');payload={type:p.type};const phrases={hug:'🫂 A giant virtual hug!',kiss:'💋 A little Christmas kiss!',cheer:'🎉 Sending you Christmas cheer!'};await S.send(u,{room:s,body:phrases[p.type],id:crypto.randomUUID()})}
 else if(k==='game'){check(Object.hasOwn(games,p.game)&&gameAllowed(games[p.game],s));const g=games[p.game];let n=0,total=g.total||g.questions.length;if(g.mode==='pairs'){const a=p.answers,b=board(u,s),matched=new Set();let wrong=0;check(Array.isArray(a)&&a.length<=12&&a.length>=1,'Invalid turns.');for(const pair of a){check(Array.isArray(pair)&&pair.length===2&&pair.every(x=>Number.isInteger(x)&&x>=0&&x<b.length&&!matched.has(x))&&pair[0]!==pair[1],'Invalid tile selection.');if(b[pair[0]]===b[pair[1]]){matched.add(pair[0]);matched.add(pair[1])}else wrong++}check(matched.size===10||a.length===12,'Finish the round first.');n=Math.max(0,matched.size/2-Math.floor(wrong/3))}else if(g.mode==='word'){check(Array.isArray(p.answers)&&p.answers.length===total&&p.answers.every(x=>typeof x==='string'&&x.length<=50),'Answer all words.');n=p.answers.filter((x,i)=>x.trim().toLowerCase()===g.questions[i][1]).length}else{const a=answers(g.questions,p.answers);n=a.filter((x,i)=>x===g.questions[i][2]).length}payload={game:p.game,year:year(),score:n,total};slot=year()+':'+p.game;const r=await add(u,s,k,payload,slot);return {...r,score:n,total}}
 else if(k==='couplequiz'){check(s==='couple','Couple only.',403);payload={answers:answers(matchQuestions,p.answers),year:year()};slot=String(year())}
 else if(k==='challenge'){payload={text:D.text(p.text,240),wheel:!!p.wheel};if(p.wheel)check(wheel.includes(payload.text),'Invalid wheel challenge.')}
 else if(k==='claim'){const r=get(rs,p.challenge,'challenge');payload={challenge:r.id,text:r.payload.text,note:D.text(p.note||'Completed!',200)};slot=r.id}
 else if(k==='approval'){D.owner(u);const r=get(rs,p.claim,'claim');check(r.author!==u.id,'Someone else must verify the host’s challenge; host claims are not scored.');payload={claim:r.id,year:year()};slot=r.id}
 else if(k==='prize'){D.owner(u);payload={title:D.text(p.title,100),details:D.text(p.details||'Top scorer wins!',350),year:year()}}
 else if(k==='santa'){D.owner(u);check(s==='family','Family only.');check(members.length>=2,'Invite at least one family member first.');const a=members.map(x=>x.id);for(let i=a.length-1;i>0;i--){const j=crypto.randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}payload={year:year(),assignments:a.map((giver,i)=>({giver,receiver:a[(i+1)%a.length]}))};slot=String(year())}
 else if(k==='tree'){D.owner(u);check(s==='family','Family only.');check(ids.has(p.from)&&ids.has(p.to)&&p.from!==p.to,'Select two different family members.');payload={from:p.from,to:p.to,relationship:D.text(p.relationship,60)};slot=p.from+':'+p.to}
 return add(u,s,k,payload,slot,photo);
}
async function photo(u,b){D.room(u,b.scope);const id=D.uuid(b.id);let r=S.mode()==='demo'?demo.find(x=>x.id===id&&x.scope===b.scope&&x.kind==='memory'):(await S.rest('holly_festive?select=photo&id=eq.'+id+'&scope=eq.'+b.scope+'&kind=eq.memory&limit=1'))[0];check(r?.photo,'Photo not found.',404);return {photo:r.photo}}
async function alerts(u){const result=[];for(const room of ['couple','family'].filter(r=>D.canRoom(u,r))){const m=await S.latestIncoming(u,room);if(m)result.push({room,id:m.id,created_at:m.created_at,name:m.sender?.display_name||'Someone',surprise:/^(🫂|💋|🎉)/u.test(m.body)})}return {alerts:result}}
module.exports={state,write,photo,alerts};
