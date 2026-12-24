'use strict';
window.Festive=(()=>{
const root=$('festiveView'), btn=(label,act,cls='secondary',attrs='')=>'<button type="button" class="btn '+cls+'" data-fun="'+act+'" '+attrs+'>'+label+'</button>';
const card=(icon,title,body,wide=false)=>'<article class="fun-card'+(wide?' wide-card':'')+'"><span class="fun-icon">'+icon+'</span><h3>'+title+'</h3>'+body+'</article>';
const list=(items,render,empty='Nothing here yet. Be the first!')=>items.length?'<div class="fun-list">'+items.map(render).join('')+'</div>':'<p class="tiny">'+empty+'</p>';
const item=(title,body)=>'<div class="fun-item"><b>'+title+'</b>'+body+'</div>';
const form=(kind,html,label='Post',attrs='')=>'<form data-kind="'+kind+'" '+attrs+'>'+html+'<button class="btn primary" type="submit">'+label+'</button></form>';
const tx=(name,label,max=200,placeholder='')=>'<label>'+label+'<input name="'+name+'" required maxlength="'+max+'" placeholder="'+esc(placeholder)+'"></label>';
const ta=(name,label,max=500,placeholder='')=>'<label>'+label+'<textarea name="'+name+'" rows="3" required maxlength="'+max+'" placeholder="'+esc(placeholder)+'"></textarea></label>';
const heading=(title,subtitle)=>'<p class="eyebrow">'+title+'</p><p>'+subtitle+'</p>';
const obj=()=>({});let scope='couple',tab='home',data=null,activeUser=null,epoch=0,alertTimer=null,countTimer=null,lastAlerts=new Map(),alertsInit=false,notice='',busy=false,spin=0,challenge='',jokeIndex=-1,quizGame=null;
const jokes=[
 ['Why did Santa refuse to eat at a Kenyan Christmas party?','He knew “just one chapati” is a legally impossible promise. 😂'],
 ['My love, are you M-Pesa?','Because every time you arrive, I get a notification in my heart. ❤️'],
 ['Why did the family’s Christmas meeting take six hours?','Everyone said “let me just add one thing.”'],
 ['Why did the chapati apply for a passport?','It heard it was the family’s most well-travelled dish — from kitchen to every plate.'],
 ['Why are Kenyan relatives excellent detectives?','One photo of you looking happy and they already know your wedding date.'],
 ['Christmas calories don’t count, right?','The sufuria has declared that it is not taking questions at this time.'],
 ['What is a Kenyan goodbye?','A 45-minute conversation while standing at the door.'],
 ['Why did the Christmas tree get a promotion?','It was outstanding in its field and had excellent branches.'],
 ['If being adorable were a national exam…','Lilian, you would have scored a distinction before opening the question paper.'],
 ['My heart has a Wi-Fi password.','Unfortunately for everyone else, it only connects to Lilian. 😌']
];
const compliments=['Your smile makes ordinary days feel like Christmas.','You deserve the last chapati. That is a serious declaration of love.','If joy had a passport, yours would be stamped everywhere.','The vibes improve the second you show up.','You are my favourite notification.'];
const dates=()=>{const now=Date.now(),y=Number(new Date(now+10800000).toISOString().slice(0,4));let c=Date.parse(y+'-12-25T00:00:00+03:00');if(now>=c&&now<c+86400000)c=now;else if(now>c)c=Date.parse((y+1)+'-12-25T00:00:00+03:00');const n=Date.parse((y+1)+'-01-01T00:00:00+03:00');const time=t=>{let s=Math.max(0,Math.floor((t-now)/1000));return s===0?'Today!':Math.floor(s/86400)+'d '+Math.floor(s%86400/3600)+'h '+Math.floor(s%3600/60)+'m '+(s%60)+'s'};return [time(c),time(n)]};
function sparkle(symbol){const e=document.createElement('div');e.className='festive-sparkle';e.setAttribute('aria-hidden','true');e.textContent=symbol;document.body.append(e);setTimeout(()=>e.remove(),1600)}
function updateCountdown(){const [c,n]=dates();if($('festiveChristmas'))$('festiveChristmas').textContent=c;if($('festiveNewYear'))$('festiveNewYear').textContent=n;const q=$('newYearSide');if(q)q.textContent=n}
function name(id){return data?.members.find(m=>m.id===id)?.display_name||'Former member'}
function items(k){return data?.items.filter(x=>x.kind===k)||[]}
function isOwner(){return activeUser?.role==='owner'}
function note(s,kind=''){notice=s;let e=$('festiveNotice');if(e){e.textContent=s;e.hidden=!s;e.className=kind==='error'?'error':'notice'}}
function selectTab(t){tab=t;notice='';quizGame=null;render()}
async function refresh(){let k=++epoch;try{const r=await api('festiveState',{scope});if(k!==epoch||!activeUser)return;data=r;render()}catch(e){if(k!==epoch||!activeUser)return;data=null;render();note(e.code==='DATABASE_SCHEMA'?'Run the v2 upgrade SQL in your existing Supabase database, then refresh.':e.message,'error')}}
function open(){if(!activeUser&&user)start(user);if(!activeUser)return;tab='home';data=null;render();refresh()}
function stop(){epoch++;activeUser=null;clearInterval(alertTimer);clearInterval(countTimer);alertTimer=null;countTimer=null;lastAlerts.clear();alertsInit=false;data=null;notice='';root.replaceChildren()}
function start(u){stop();activeUser=u;scope=u.role==='family'?'family':'couple';tab='home';alertTimer=setInterval(pollAlerts,12000);countTimer=setInterval(updateCountdown,1000);pollAlerts();updateCountdown()}
async function pollAlerts(){const u=activeUser;if(!u)return;try{const r=await api('alerts');if(!activeUser||activeUser.id!==u.id)return;for(const a of r.alerts){const last=lastAlerts.get(a.room);if(alertsInit&&a.id!==last&&Date.now()-Date.parse(a.created_at)<60000){const title=a.surprise?'A festive surprise!':'New message in '+(a.room==='couple'?'Just us':'Family lounge');toast(title+' · '+a.name);if(a.surprise)sparkle('❤️ ✨ 🫂');if('Notification'in window&&Notification.permission==='granted'){try{const reg=await navigator.serviceWorker?.getRegistration();if(reg)await reg.showNotification(title,{body:a.name+' sent you something. Open Holly & Home to see it.',icon:'/assets/icon-192.png',tag:'holly-'+a.room});else new Notification(title,{body:'Open Holly & Home to see it.'})}catch{}}}lastAlerts.set(a.room,a.id)}alertsInit=true}catch{}}
function render(){
 if(!activeUser)return;
 const who=scope==='couple'?'Alexander & Lilian':'Family playground';
 const prizes=items('prize').filter(r=>r.payload.year===data?.year),prize=prizes[0]?.payload;
 const leaders=data?.standings||[],high=leaders[0]?.score||0,winCount=leaders[0]?.wins||0,winners=leaders.filter(x=>x.wins===winCount&&x.score===high&&(high>0||winCount>0));
 const allTabs=[['home','🎉 Playground'],['games','🏆 Games'],['challenges','🎡 Challenges'],['memories','📸 Memory wall'],['polls','🗳️ Polls'],['celebrations','🎂 Celebrations'],['gratitude','🙏 Gratitude'],['capsules','💌 Time capsule'],...(scope==='family'?[['santa','🎁 Secret Santa'],['tree','🌳 Family tree']]:[])];
 root.innerHTML='<div class="festive-hero"><p class="eyebrow">'+esc(who)+'</p><h2>LET THE<br>FESTIVITIES BEGIN!</h2><p>Games, Christmas magic and a little friendly competition.</p><div class="festive-counts"><div><small>🎄 CHRISTMAS</small><strong id="festiveChristmas">'+dates()[0]+'</strong></div><div><small>🎆 NEW YEAR</small><strong id="festiveNewYear">'+dates()[1]+'</strong></div></div></div>'+
 (isOwner()?'<div class="scope-tabs"><button data-scope="couple" class="'+(scope==='couple'?'active':'')+'">❤️ Just us</button><button data-scope="family" class="'+(scope==='family'?'active':'')+'">🎄 Family playground</button></div>':'')+
 '<div class="prize-banner"><div>🏆 🎁 ✨</div><strong>BIG WINNERS! BIG PRIZES!</strong><p>'+esc(prize?prize.title+' — '+prize.details:'Play games, earn points and climb the leaderboard! The host will announce the prize.')+'</p>'+(winners.length?'<p><b>Current leader'+(winners.length>1?'s':'')+':</b> '+esc(winners.map(x=>x.name).join(', '))+' · '+winCount+' game win(s) · '+high+' pts</p>':'')+(isOwner()?btn(prize?'Update prize':'Announce a prize','prize','secondary'):'')+'</div>'+
 '<div class="festive-tabs">'+allTabs.map(([id,label])=>'<button class="'+(id===tab?'active':'')+'" data-tab="'+id+'">'+label+'</button>').join('')+'</div><div id="festiveNotice" class="notice" '+(notice?'':'hidden')+'>'+esc(notice)+'</div>'+
 (!data?'<div class="fun-card"><p>Loading your festive playground…</p>'+btn('Retry','refresh')+'</div>':'<div class="festive-grid">'+section()+'</div>');
 updateCountdown();
}
function section(){
 const cards=[];
 if(tab==='home'){
  cards.push(card('😂',scope==='couple'?'Make Lilian laugh':'Kenyan Christmas laughs','<p>Kenyan jokes, groan-worthy puns and silly compliments.</p><div id="jokeText" class="fun-item"><b>Ready for a good laugh?</b></div>'+btn('Tell me a joke','joke','primary')+' '+btn('Give a compliment','compliment')+' '+btn('Share in chat','shareJoke','secondary','disabled')));
  cards.push(card('🫂',scope==='couple'?'A little love surprise':'Spread the Christmas cheer','<p>Send a surprise straight into your '+(scope==='couple'?'private chat':'family lounge')+'.</p>'+btn('🫂 Send hug','hug','primary','data-type="hug"')+' '+(scope==='couple'?btn('💋 Send kiss','hug','secondary','data-type="kiss"'):'')+' '+btn('🎉 Send cheer','hug','secondary','data-type="cheer"')));
  if(scope==='couple')cards.push(card('💑','Would you rather?','<p>Pick a silly question to get your other half talking.</p><div class="fun-item" id="ratherText">Road trip with no playlist or movie night with no snacks?</div>'+btn('New question','rather','primary')+' '+btn('Send question to chat','shareRather')));
  cards.push(card('🏆','The leaderboard','<p>Win the most games to lead! Each correct answer earns 1 point; verified challenges earn 3. Points break ties.</p>'+leaderboard()+btn('Play a game','switch','primary','data-destination="games"'),true));
  cards.push(card('🔔','Message alerts','<p>Get private, generic notifications for new messages while Holly & Home is open, including if you are playing games. Background push is not included.</p>'+btn('Enable device alerts','notifications','primary')+' '+btn('Refresh activities','refresh')));
  const today=new Date(Date.now()+10800000).toISOString().slice(0,10),upcoming=items('celebration').map(r=>{let d=r.payload.date;if(r.payload.type!=='Other'){let y=Number(today.slice(0,4));d=y+'-'+r.payload.date.slice(5);if(d<today)d=(y+1)+'-'+r.payload.date.slice(5)}return {...r,next:d}}).filter(r=>r.next>=today).sort((a,b)=>a.next.localeCompare(b.next)).slice(0,3);cards.push(card('🎂','Coming up',list(upcoming,r=>item(esc(r.payload.name),'<p>'+esc(r.next)+(r.next===today?' · 🎉 Today!':' · '+Math.ceil((Date.parse(r.next)-Date.parse(today))/86400000)+' days away')+'</p>'),'No upcoming dates yet.')+btn('Manage celebrations','switch','secondary','data-destination="celebrations"')));
  cards.push(card('🎡','Take a festive challenge' ,'<p>Spin for a silly dare, challenge your loved ones and claim points.</p>'+btn('Go to challenges','switch','primary','data-destination="challenges"')));
 }
 if(tab==='games'){
  cards.push(card('🏆','Season leaderboard',leaderboard()+'<p class="tiny">One scored attempt per game per year. Most game wins ranks first; points break ties. Tied top game scores each count as a win. The host decides actual prizes.</p>',true));
  for(const [id,g] of Object.entries(data.games)){const r=data.gameResults[id];const leaders=(data.gameBest[id]||[]).slice().sort((a,b)=>b.score-a.score);cards.push(card(id==='trivia'?'🎄':id==='kenya'?'🇰🇪':'🧩',esc(g.name),'<p>'+g.questions.length+' questions · '+g.questions.length+' possible points.</p>'+(r?'<div class="result-celebrate">Your score: '+r.score+'/'+r.total+' 🎉</div>':btn('Play for points','game','primary','data-game="'+id+'"'))+(leaders.length?'<p class="tiny">Best: '+esc(leaders.filter(x=>x.score===leaders[0].score).map(x=>x.name).join(', '))+' · '+leaders[0].score+' pts</p>':'')))}
  if(scope==='couple'){const q=data.quiz;cards.push(card('💕','How well do you know us?','<p>Both choose your own answers privately. When you both finish, see how many matched!</p>'+(q.ready?'<div class="result-celebrate">'+q.matches+'/'+q.total+' matching answers 💖</div>'+data.matchQuestions.map(([question,opts],i)=>'<div class="fun-item"><b>'+esc(question)+'</b>'+q.results.map(r=>'<p>'+esc(r.name)+': '+esc(opts[r.answers[i]])+'</p>').join('')+'</div>').join(''):q.submitted?'<p class="result-celebrate">Answers saved! Waiting for your other half.</p>'+btn('Check again','refresh'):btn('Take the couples quiz','match','primary')),true))}
 }
 if(tab==='challenges'){
  cards.push(card('🎡','Christmas challenge wheel','<div id="wheelVisual" class="wheel-visual"><span>🎅</span></div><p id="wheelResult" class="result-celebrate" hidden></p>'+btn('SPIN THE WHEEL!','spin','primary')+' '+btn('Post this challenge','postWheel','secondary','disabled')));
  cards.push(card('🙌','Create a challenge',form('challenge',ta('text','Challenge your people',240,'e.g. Funniest Christmas selfie wins!'),'Post challenge')));
  cards.push(card('🔥','Challenge board',list(items('challenge'),r=>item(esc(r.payload.text),'<p class="tiny">From '+esc(r.name)+'</p>'+ (items('claim').some(c=>c.author===activeUser.id&&c.payload.challenge===r.id)?'<p>✅ Claimed</p>':btn('I completed it!','claim','primary','data-id="'+r.id+'"')))),true));
  cards.push(card('💪','Completed challenges',list(items('claim'),r=>item(esc(r.name)+' · '+esc(r.payload.text),'<p>'+esc(r.payload.note)+'</p><p class="tiny">'+(r.payload.approved?'✅ Verified · 3 pts':'Awaiting host verification')+'</p>'+(!r.payload.approved&&isOwner()&&r.author!==activeUser.id?btn('Verify +3 points','approve','primary','data-id="'+r.id+'"'):'')+(isOwner()&&r.author===activeUser.id?'<p class="tiny">Host cannot self-award points.</p>':''))),true));
 }
 if(tab==='memories'){
  cards.push(card('📸','Share a memory','<p>Choose a photograph and add a little caption. Only this room can see it.</p>'+form('memory','<label>Photo<input type="file" name="photo" accept="image/*" required></label>'+tx('caption','Caption',220,'Christmas with the people I love'),'Upload memory'),true));
  cards.push(card('🖼️','Memory wall',list(items('memory'),r=>item(esc(r.payload.caption),'<p class="tiny">'+esc(r.name)+'</p><div id="photo-'+r.id+'"></div>'+btn('View photograph','photo','secondary','data-id="'+r.id+'"'))),true));
 }
 if(tab==='polls'){
  cards.push(card('🗳️','Ask everyone',form('poll',tx('question','Question',180,'What should we eat on Christmas?')+ta('options','Options (one per line)',480,'Chapati\nNyama choma\nPilau'),'Create poll'),true));
  cards.push(card('📊','Open polls',list(items('poll'),r=>item(esc(r.payload.question),'<p class="tiny">By '+esc(r.name)+'</p>'+r.payload.options.map((o,i)=>'<button class="poll-option '+(r.payload.myVote===i?'mine':'')+'" data-fun="vote" data-id="'+r.id+'" data-choice="'+i+'" '+(r.payload.myVote!==null?'disabled':'')+'>'+esc(o)+' · '+r.payload.counts[i]+' vote(s)'+(r.payload.myVote===i?' ✓':'')+'</button>').join(''))),true));
 }
 if(tab==='celebrations'){
  const today=new Date(Date.now()+10800000).toISOString().slice(0,10);
  cards.push(card('🎂','Add a celebration',form('celebration',tx('name','Who or what are we celebrating?',70,'Lilian’s birthday')+'<label>Type<select name="type"><option>Birthday</option><option>Anniversary</option><option>Other</option></select></label><label>Date<input type="date" name="date" required></label>','Save date')));
  cards.push(card('🎈','Celebrations & reminders',list(items('celebration').map(r=>{const m=r.payload.date.slice(5),y=Number(today.slice(0,4));let d=r.payload.type==='Other'?r.payload.date:y+'-'+m;if(r.payload.type!=='Other'&&d<today)d=(y+1)+'-'+m;return {...r,next:d}}).sort((a,b)=>a.next.localeCompare(b.next)),r=>item(esc(r.payload.name),'<p>'+esc(r.payload.type)+' · '+esc(r.next)+'</p><p class="tiny">'+(r.next===today?'🎉 Today!':r.next<today?'Past event':Math.ceil((Date.parse(r.next)-Date.parse(today))/86400000)+' days away')+'</p>'))+'<p class="tiny">Birthdays and anniversaries repeat annually. Reminders are shown here when you open the app.</p>'));
 }
 if(tab==='gratitude'){
  cards.push(card('🙏','A little gratitude',form('gratitude',ta('text','What are you grateful for?',500,'Today I am thankful for…'),'Share gratitude')));
  cards.push(card('✨','Gratitude wall',list(items('gratitude'),r=>item(esc(r.name),'<p>'+esc(r.payload.text)+'</p>')),true));
 }
 if(tab==='capsules'){
  cards.push(card('💌','A letter to next Christmas','<p>Your note stays sealed until 25 December '+(data.year+1)+' (Kenya time). It will then be readable by members of this room.</p>'+form('capsule',ta('text','Write a message to the future',1000,'Dear future us…'),'Seal time capsule'),true));
  cards.push(card('🔐','Sealed and opened capsules',list(items('capsule'),r=>item(esc(r.name),r.payload.locked?'<p>🔒 Sealed until '+esc(r.payload.unlock.slice(0,10))+'</p>':'<p>'+esc(r.payload.text)+'</p>')),true));
 }
 if(tab==='santa'){
  const draw=items('santa').find(r=>r.payload.year===data.year);
  cards.push(card('🎁','Secret Santa','<p>Each active family member gets another person to surprise. Nobody draws themselves. Your recipient is revealed only to you.</p>'+(draw?'<div class="result-celebrate">'+(draw.payload.recipient?'Your secret recipient: '+esc(draw.payload.recipient)+' 🎁':'You joined after this draw.')+'</div><p class="tiny">'+draw.payload.participants+' people in this year’s draw.</p>':isOwner()?'<p>'+data.members.length+' active family members. The draw is final for this year.</p>'+btn('Draw Secret Santa','santa','primary'):'<p>Waiting for Alexander to start the draw.</p>'),true));
 }
 if(tab==='tree'){
  const opts=data.members.map(m=>'<option value="'+m.id+'">'+esc(m.display_name)+'</option>').join('');
  cards.push(card('🌳','Our family connections','<p>Explore who is connected to whom. The host can add relationships between registered family members.</p>'+list(items('tree'),r=>'<div class="fun-item tree-line"><button type="button" class="tree-person" data-fun="person" data-id="'+r.payload.from+'">'+esc(name(r.payload.from))+'</button><span class="tree-relation">— '+esc(r.payload.relationship)+' →</span><button type="button" class="tree-person" data-fun="person" data-id="'+r.payload.to+'">'+esc(name(r.payload.to))+'</button></div>')+(isOwner()?form('tree','<label>Person<select name="from">'+opts+'</select></label><label>Relationship<input name="relationship" maxlength="60" required placeholder="e.g. parent of"></label><label>Other person<select name="to">'+opts+'</select></label>','Add connection'):'') ,true));
 }
 return cards.join('');
}
function leaderboard(){const a=data.standings,top=a[0]?.score||0,w=a[0]?.wins||0;return a.map((m,i)=>'<div class="leader-row"><b>'+(m.wins===w&&m.score===top&&(top>0||w>0)?'🏆 ':i+1+'. ')+esc(m.name)+'</b><strong>'+m.wins+' wins · '+m.score+' pts</strong></div>').join('')}
async function write(kind,payload,{reload=true}={}){if(busy)return;const e=epoch,s=scope,u=activeUser?.id;busy=true;try{const r=await api('festiveWrite',{scope:s,kind,payload});if(!activeUser||activeUser.id!==u||scope!==s)return r;notice='Saved! 🎉';toast('Saved! 🎉');if(reload&&epoch===e)await refresh();return r}catch(err){if(activeUser&&scope===s)note(err.message,'error');toast(err.message);return null}finally{busy=false}}
function quizDialog(id){
 const match=id==='match',g=match?{name:'How well do you know us?',questions:data.matchQuestions}:data.games[id];if(!g)return;
 showDialog(g.name,'<form id="gameQuiz">'+g.questions.map(([q,opts],i)=>'<fieldset class="game-question"><legend>'+ (i+1)+'. '+esc(q)+'</legend>'+opts.map((o,j)=>'<label><input required type="radio" name="q'+i+'" value="'+j+'"> '+esc(o)+'</label>').join('')+'</fieldset>').join('')+'<button class="btn primary" type="submit">'+(match?'Save secret answers':'Submit for points')+'</button></form>');
 $('gameQuiz').onsubmit=async e=>{e.preventDefault();const a=Array.from(new FormData(e.target).values()).map(Number),b=e.target.querySelector('button');b.disabled=true;const r=await write(match?'couplequiz':'game',match?{answers:a}:{game:id,answers:a});if(r){closeDialog();if(!match)showDialog('🎉 Your game score','<div class="result-celebrate score-large">'+r.score+' / '+r.total+'</div><p>Your points count on the leaderboard!</p>')}else b.disabled=false};
}
async function compress(file){
 if(!file||file.size>12000000)throw Error('Choose an image smaller than 12 MB.');let img,url=URL.createObjectURL(file);try{img=await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('This image cannot be opened. Try JPG or PNG.'));i.src=url});let max=940;for(let i=0;i<7;i++){let w=Math.max(1,Math.round(img.naturalWidth*Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight)))),h=Math.max(1,Math.round(img.naturalHeight*Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight))));const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,w,h);ctx.drawImage(img,0,0,w,h);const s=c.toDataURL('image/jpeg',Math.max(.45,.8-i*.06));if(s.length<=315000)return s;max=Math.floor(max*.75)}throw Error('Photo is too large after compression.')}finally{URL.revokeObjectURL(url)}
}
root.addEventListener('submit',async e=>{const f=e.target.closest('form[data-kind]');if(!f)return;e.preventDefault();if(busy)return;const k=f.dataset.kind,p=values(f),b=f.querySelector('button[type=submit]'),originalScope=scope,originalUser=activeUser?.id;b.disabled=true;try{if(k==='poll')p.options=p.options.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);if(k==='memory')p.photo=await compress(f.elements.photo.files[0]);if(scope!==originalScope||activeUser?.id!==originalUser)return;await write(k,p)}catch(err){note(err.message,'error')}finally{b.disabled=false}});
root.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;if(b.dataset.scope){if(scope===b.dataset.scope)return;scope=b.dataset.scope;tab='home';notice='';data=null;render();refresh();return}if(b.dataset.tab){selectTab(b.dataset.tab);return}
 const a=b.dataset.fun;if(!a)return;
 if(a==='refresh'){refresh();return}if(a==='switch'){selectTab(b.dataset.destination);return}
 if(a==='joke'||a==='compliment'){let text;if(a==='joke'){const options=scope==='couple'?jokes:jokes.filter((_,i)=>![1,8,9].includes(i));jokeIndex=(jokeIndex+1+Math.floor(Math.random()*Math.max(1,options.length-1)))%options.length;const j=options[jokeIndex];text=j.join(' — ')}else text=compliments[Math.floor(Math.random()*compliments.length)];$('jokeText').textContent=text;root.querySelector('[data-fun=shareJoke]').disabled=false;return}
 if(a==='rather'){const choices=['Would you rather get unlimited chapati or unlimited cuddles?','Would you rather sing a Christmas song in public or do a silly dance together?','Would you rather spend a weekend at the coast or in a cosy cabin?','Would you rather be the family photographer or the official food taster?','Would you rather cook dinner together or dress up for a date?','Would you rather read each other’s mind for ten minutes or relive our funniest date?'];$('ratherText').textContent=choices[Math.floor(Math.random()*choices.length)];return}
 if(a==='shareRather'){try{await api('send',{room:'couple',body:'💑 '+$('ratherText').textContent,id:crypto.randomUUID()});toast('Sent to Just us!')}catch(err){note(err.message,'error')}return}
 if(a==='shareJoke'){const text=$('jokeText').textContent;try{await api('send',{room:scope,body:text,id:crypto.randomUUID()});toast('Shared to chat!')}catch(err){note(err.message,'error')}return}
 if(a==='notifications'){if(!('Notification'in window)){toast('This browser does not support device alerts. In-app alerts still work.');return}try{const p=await Notification.requestPermission();toast(p==='granted'?'Message alerts enabled while app is open.':'Notification permission was not granted. In-app alerts still work.')}catch{toast('Use browser notification settings to enable alerts.')}return}
 if(!data&&a!=='prize')return;
 if(a==='hug'){if(await write('hug',{type:b.dataset.type}))sparkle(b.dataset.type==='kiss'?'💋 ❤️ 💋':b.dataset.type==='hug'?'🫂 ❤️ 🫂':'🎉 ✨ 🎉');return}if(a==='game'||a==='match'){quizDialog(a==='match'?'match':b.dataset.game);return}
 if(a==='spin'){const w=$('wheelVisual');spin+=720+Math.floor(Math.random()*360);w.style.transform='rotate('+spin+'deg)';challenge=data.wheel[Math.floor(Math.random()*data.wheel.length)];b.disabled=true;setTimeout(()=>{const r=$('wheelResult');if(r){r.textContent=challenge;r.hidden=false;root.querySelector('[data-fun=postWheel]').disabled=false}b.disabled=false},1050);return}
 if(a==='postWheel'){await write('challenge',{text:challenge,wheel:true});return}
 if(a==='claim'){const noteText=prompt('What did you do? (Optional)','Completed!');if(noteText===null)return;await write('claim',{challenge:b.dataset.id,note:noteText||'Completed!'});return}
 if(a==='approve'){await write('approval',{claim:b.dataset.id});return}
 if(a==='vote'){await write('vote',{poll:b.dataset.id,choice:Number(b.dataset.choice)});return}
 if(a==='santa'){if(confirm('Start this year’s Secret Santa draw? It cannot be redrawn in the app.'))await write('santa',{});return}
 if(a==='photo'){b.disabled=true;try{const r=await api('festivePhoto',{scope,id:b.dataset.id});if(!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(r.photo))throw Error('Invalid photograph.');const img=document.createElement('img');img.src=r.photo;img.alt='Shared room memory';$('photo-'+b.dataset.id)?.replaceChildren(img);b.textContent='Photograph loaded'}catch(err){note(err.message,'error');b.disabled=false}return}
 if(a==='person'){const connections=items('tree').filter(r=>r.payload.from===b.dataset.id||r.payload.to===b.dataset.id);showDialog(name(b.dataset.id),'<p>Family connections</p>'+connections.map(r=>'<p>'+esc(name(r.payload.from))+' — '+esc(r.payload.relationship)+' → '+esc(name(r.payload.to))+'</p>').join(''));return}
 if(a==='prize'){showDialog('🏆 Announce the grand prize!','<p>Set the real reward yourself. There is no automatic payment or prize fulfilment.</p><form id="prizeForm">'+tx('title','Prize name',100,'e.g. Christmas champion trophy')+ta('details','Prize details',350,'What will the top scorer win?')+'<button class="btn primary" type="submit">Announce prize</button></form>');$('prizeForm').onsubmit=async e=>{e.preventDefault();const r=await write('prize',values(e.target));if(r)closeDialog()};return}
});
return {start,stop,open};
})();
