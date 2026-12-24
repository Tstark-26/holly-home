'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
process.env.DEMO_MODE='1';delete process.env.SUPABASE_URL;delete process.env.SUPABASE_SECRET_KEY;
const handler=require('../api/index'),D=require('../lib/domain'),S=require('../lib/store');
const request=(action,body={},cookie='',opts={})=>new Promise(resolve=>{
 const res={statusCode:0,headers:{},setHeader(k,v){this.headers[k]=v},end(v){let json;try{json=JSON.parse(v)}catch{json=v}resolve({status:this.statusCode,headers:this.headers,body:json,cookie:String(this.headers['Set-Cookie']||'').split(';')[0]})}};
 handler({method:opts.method||'POST',url:opts.url||'/api',headers:{host:'localhost','content-type':'application/json',cookie,...opts.headers},body:{action,...body},socket:{remoteAddress:'127.0.0.1'}},res);
});
test('passwords are salted and verified, private room authorization',async()=>{const pass='ChristmasTest123!',a=await D.hashPassword(pass),b=await D.hashPassword(pass);assert.notEqual(a,b);assert(await D.checkPassword(pass,a));assert.equal(await D.checkPassword('wrong',a),false);assert.equal(D.canRoom({role:'family',active:true},'couple'),false);assert.equal(D.canRoom({role:'family',active:true},'family'),true)});
test('two-way chat, distinct rooms, reactions, private assets, invitation lifecycle and revocation',async()=>{const h=await request('',{},'',{method:'GET'});assert.equal(h.body.mode,'demo');assert.equal((await request('me')).status,401);assert.equal((await request('',{},'',{method:'GET',url:'/api?asset=portrait'})).status,401);
 const owner=await request('login',{demo:'owner'}),partner=await request('login',{demo:'partner'});assert.equal(owner.status,200);assert.equal(partner.status,200);assert(owner.headers['Set-Cookie'].includes('HttpOnly'));assert(owner.headers['Set-Cookie'].includes('SameSite=Strict'));assert.notEqual(owner.cookie,partner.cookie);
 const send={id:crypto.randomUUID(),room:'couple',body:'Merry Christmas, Lilian! 🎄'};assert.equal((await request('send',send,owner.cookie)).status,201);const got=await request('sync',{room:'couple'},partner.cookie);assert(got.body.messages.some(m=>m.body===send.body));
 const reply={id:crypto.randomUUID(),room:'couple',body:'Merry Christmas, Alex! ❤️'};assert.equal((await request('send',reply,partner.cookie)).status,201);assert((await request('sync',{room:'couple'},owner.cookie)).body.messages.some(m=>m.id===reply.id));assert.equal((await request('react',{id:send.id,emoji:'❤️'},partner.cookie)).status,200);assert((await request('sync',{room:'couple'},owner.cookie)).body.messages.find(m=>m.id===send.id).reactions.some(r=>r.emoji==='❤️'));
 assert.equal((await request('',{},owner.cookie,{method:'GET',url:'/api?asset=portrait'})).status,200);assert.equal((await request('invite',{label:'Mum'},partner.cookie)).status,403);
 const inv=await request('invite',{label:'Test family',role:'family'},owner.cookie);assert.equal(inv.status,201);const code=inv.body.invite.code;assert.equal(code.length,40);const claim={code,display_name:'Test Cousin',username:'cousin_test',password:'ChristmasTest123!'};const cousin=await request('join',claim);assert.equal(cousin.status,200);assert.equal(cousin.body.user.role,'family');assert.equal((await request('join',{...claim,username:'other_test'})).status,400);assert.equal((await request('sync',{room:'couple'},cousin.cookie)).status,403);assert.equal((await request('send',{id:crypto.randomUUID(),room:'couple',body:'Blocked'},cousin.cookie)).status,403);assert.equal((await request('react',{id:send.id,emoji:'😂'},cousin.cookie)).status,403);assert.equal((await request('',{},cousin.cookie,{method:'GET',url:'/api?asset=portrait'})).status,403);
 const fam={id:crypto.randomUUID(),room:'family',body:'Hello family!'};assert.equal((await request('send',fam,cousin.cookie)).status,201);assert((await request('sync',{room:'family'},owner.cookie)).body.messages.some(m=>m.id===fam.id));assert.equal((await request('sync',{room:'family'},owner.cookie)).body.messages.some(m=>m.id===send.id),false);assert.equal((await request('deleteMessage',{id:send.id},partner.cookie)).status,403);
 assert.equal((await request('removeMember',{id:cousin.body.user.id},owner.cookie)).status,200);assert.equal((await request('sync',{room:'family'},cousin.cookie)).status,401);assert.equal((await request('logout',{},owner.cookie)).status,200);assert.equal((await request('me',{},owner.cookie)).status,401);
 assert.equal((await request('login',{demo:'owner'},'',{headers:{origin:'https://other.example'}})).status,403);
});
test('modern Supabase key sent as apikey only; health reports actual database response',async()=>{const oldFetch=global.fetch;process.env.SUPABASE_URL='https://sample.supabase.co';process.env.SUPABASE_SECRET_KEY='sb_secret_TEST_ONLY';let seen=false;global.fetch=async(url,opts)=>{assert(url.endsWith('/rest/v1/rpc/holly_v4_health'));assert.equal(opts.headers.apikey,'sb_secret_TEST_ONLY');assert.equal(opts.headers.Authorization,undefined);seen=true;return {ok:true,status:200,json:async()=>true}};try{assert.deepEqual(await S.health(),{mode:'live',database:'connected',version:4});assert(seen);global.fetch=async()=>({ok:false,status:401,json:async()=>({code:'invalid'})});const bad=await S.health();assert.equal(bad.database,'error');assert.equal(bad.code,'DATABASE_AUTH')}finally{global.fetch=oldFetch;delete process.env.SUPABASE_URL;delete process.env.SUPABASE_SECRET_KEY}});

test('v2: Alexander, isolated activities, secret santa, scores, memories, ballots and time capsule',async()=>{
 const owner=await request('login',{demo:'owner'}),partner=await request('login',{demo:'partner'});
 assert.equal(owner.body.user.display_name,'Alexander');assert.deepEqual((await request('me',{},partner.cookie)).body.rooms,['couple']);
 assert.equal((await request('sync',{room:'family'},partner.cookie)).status,403);
 assert.equal((await request('send',{id:crypto.randomUUID(),room:'family',body:'Forbidden'},partner.cookie)).status,403);
 const inv=await request('invite',{label:'Family Test 2',role:'family'},owner.cookie);
 const family=await request('join',{code:inv.body.invite.code,display_name:'Test Aunt',username:'aunt_test',password:'ChristmasTest123!'});
 assert.equal(family.status,200);
 const w=(r,scope,kind,payload)=>request('festiveWrite',{scope,kind,payload},r.cookie);
 const st=(r,scope)=>request('festiveState',{scope},r.cookie);
 assert.equal((await st(partner,'family')).status,403);assert.equal((await st(family,'couple')).status,403);
 assert(!(await request('members',{},partner.cookie)).body.members.some(m=>m.role==='family'));
 assert(!(await request('members',{},family.cookie)).body.members.some(m=>m.role==='partner'));
 assert.equal((await w(owner,'couple','gratitude',{text:'Private gratitude'})).status,201);
 assert.equal((await w(family,'family','gratitude',{text:'Public-to-family gratitude'})).status,201);
 assert(!(await st(owner,'family')).body.items.some(x=>x.payload.text==='Private gratitude'));
 assert(!(await st(owner,'couple')).body.items.some(x=>x.payload.text==='Public-to-family gratitude'));
 const poll=await w(owner,'family','poll',{question:'Lunch?',options:['Chapati','Pilau']});assert.equal(poll.status,201);
 assert.equal((await w(family,'family','vote',{poll:poll.body.id,choice:0})).status,201);
 assert.equal((await w(family,'family','vote',{poll:poll.body.id,choice:1})).status,409);
 let s=(await st(owner,'family')).body;assert.deepEqual(s.items.find(x=>x.id===poll.body.id).payload.counts,[1,0]);
 assert.equal((await w(owner,'family','capsule',{text:'Secret future text'})).status,201);
 const capsule=(await st(owner,'family')).body.items.find(x=>x.kind==='capsule');
 assert(capsule.payload.locked);assert.equal(capsule.payload.text,null);
 assert.equal((await w(owner,'family','game',{game:'trivia',answers:[0,1,2,1,2]})).body.score,5);
 assert.equal((await w(family,'family','game',{game:'trivia',answers:[0,1,0,0,0]})).body.score,2);
 assert.equal((await w(owner,'family','game',{game:'trivia',answers:[0,1,2,1,2]})).status,409);
 assert.equal((await w(family,'family','game',{game:'love',answers:[0,1,2,1,2]})).status,400);
 s=(await st(owner,'family')).body;assert.equal(s.standings[0].name,'Alexander');assert.equal(s.standings[0].wins,1);assert.equal(s.standings[0].score,5);assert.equal(s.games.trivia.questions[0].length,2);
 const quiz=[0,1,2,3,0,1];assert.equal((await w(owner,'couple','couplequiz',{answers:quiz})).status,201);
 s=(await st(partner,'couple')).body;assert.equal(s.quiz.ready,false);assert(!('results'in s.quiz));assert.equal((await w(partner,'couple','couplequiz',{answers:quiz})).status,201);assert.equal((await st(owner,'couple')).body.quiz.matches,6);
 assert.equal((await w(family,'family','santa',{})).status,403);assert.equal((await w(owner,'family','santa',{})).status,201);
 const santa=(await st(owner,'family')).body.items.find(x=>x.kind==='santa'),santa2=(await st(family,'family')).body.items.find(x=>x.kind==='santa');assert.equal(santa.payload.recipient,'Test Aunt');assert.equal(santa2.payload.recipient,'Alexander');assert(!('assignments'in santa.payload));assert.equal((await w(owner,'family','santa',{})).status,409);
 const challenge=await w(owner,'family','challenge',{text:'Tell a joke'});const claim=await w(family,'family','claim',{challenge:challenge.body.id,note:'Done!'});
 assert.equal((await w(owner,'family','approval',{claim:claim.body.id})).status,201);assert.equal((await w(family,'family','approval',{claim:claim.body.id})).status,403);
 assert.equal((await w(owner,'family','prize',{title:'Christmas trophy',details:'Winner gets a trophy'})).status,201);
 assert.equal((await w(owner,'family','tree',{from:owner.body.user.id,to:family.body.user.id,relationship:'relative of'})).status,201);
 assert.equal((await w(owner,'family','celebration',{name:'Birthday',type:'Birthday',date:'2030-06-12'})).status,201);
 assert.equal((await w(partner,'couple','hug',{type:'kiss'})).status,201);assert((await request('sync',{room:'couple'},owner.cookie)).body.messages.some(m=>m.body.startsWith('💋')));
 const jpeg='data:image/jpeg;base64,'+Buffer.from([255,216,255,217]).toString('base64');
 const memory=await w(owner,'couple','memory',{caption:'Private photo',photo:jpeg});assert.equal(memory.status,201);
 const priv=(await st(owner,'couple')).body.items.find(x=>x.id===memory.body.id);assert(!('photo'in priv.payload));
 assert.equal((await request('festivePhoto',{scope:'family',id:memory.body.id},family.cookie)).status,404);
 assert.equal((await request('festivePhoto',{scope:'couple',id:memory.body.id},family.cookie)).status,403);
 assert.equal((await request('festivePhoto',{scope:'couple',id:memory.body.id},partner.cookie)).body.photo,jpeg);
 const alert=await request('alerts',{},partner.cookie);assert.equal(alert.status,200);assert(alert.body.alerts.every(a=>a.room==='couple'));
});

test('v2 festive screen renders every section for its room and uses authorized scope',async()=>{
 const vm=require('node:vm'),fs=require('node:fs'),F=require('../lib/festive');
 const u=(await S.login({demo:'owner'})).user,events={};
 const root={innerHTML:'',addEventListener(type,fn){events[type]=fn},replaceChildren(){this.innerHTML=''}};
 const context=vm.createContext({window:{},$:id=>id==='festiveView'?root:null,esc:s=>String(s??'').replace(/[<>&"']/g,'?'),api:async(action,b)=>action==='festiveState'?F.state(u,b.scope):F.alerts(u),toast(){},setInterval(){return 1},clearInterval(){},setTimeout(){},clearTimeout(){},console,Date,Math,user:u});
 vm.runInContext(fs.readFileSync(require.resolve('../public/festive.js'),'utf8'),context);
 context.window.Festive.start(u);context.window.Festive.open('couple');await new Promise(r=>setTimeout(r,30));
 assert(root.innerHTML.includes('BIG WINNERS! BIG PRIZES!'));
 const click=async(dataset)=>{await events.click({target:{closest(){return {dataset}}}});await new Promise(r=>setTimeout(r,10))};
 for(const [tab,label] of [['games','How well do you know us?'],['challenges','Christmas challenge wheel'],['memories','Memory wall'],['polls','Open polls'],['celebrations','Celebrations & reminders'],['gratitude','Gratitude wall'],['capsules','Sealed and opened capsules']]){await click({tab});assert(root.innerHTML.includes(label),tab)}
 await click({scope:'family'});for(const [tab,label] of [['games','Season leaderboard'],['santa','Secret Santa'],['tree','Our family connections']]){await click({tab});assert(root.innerHTML.includes(label),tab)}
 assert(!root.innerHTML.includes('How well do you know us?'));
 context.window.Festive.stop();
});

test('v3: private gallery, reactions, comments, new scored games',async()=>{
 const owner=await request('login',{demo:'owner'}),partner=await request('login',{demo:'partner'});
 const inv=await request('invite',{label:'Gallery tester',role:'family'},owner.cookie),family=await request('join',{code:inv.body.invite.code,display_name:'Gallery Cousin',username:'gallery_cousin',password:'ChristmasTest123!'});
 const st=(r,scope)=>request('galleryState',{scope},r.cookie);
 assert.equal((await request('galleryState',{scope:'family'})).status,401);
 assert.equal((await st(partner,'family')).status,403);assert.equal((await st(family,'couple')).status,403);
 const f=(await st(family,'family')).body;assert.equal(f.photos.length,16);assert(f.photos.every(x=>x.scope==='family'&&!('file'in x)));
 const c=(await st(partner,'couple')).body;assert.equal(c.photos.length,3);assert(c.photos.every(x=>x.scope==='couple'));
 assert.equal((await request('',{},'',{method:'GET',url:'/api?galleryPhoto=family-01'})).status,401);
 assert.equal((await request('',{},partner.cookie,{method:'GET',url:'/api?galleryPhoto=family-01'})).status,403);
 assert.equal((await request('',{},family.cookie,{method:'GET',url:'/api?galleryPhoto=couple-01'})).status,403);
 const image=await request('',{},family.cookie,{method:'GET',url:'/api?galleryPhoto=family-01'});assert.equal(image.status,200);assert.equal(image.headers['Cache-Control'],'private, no-store');
 const w=(r,scope,kind,payload)=>request('festiveWrite',{scope,kind,payload},r.cookie);
 assert.equal((await w(family,'family','galleryComment',{photoId:'family-01',text:'So much joy!'})).status,201);
 assert.equal((await w(family,'family','galleryHeart',{photoId:'family-01'})).status,201);
 assert.equal((await w(family,'family','galleryHeart',{photoId:'family-01'})).status,409);
 assert.equal((await w(family,'family','galleryComment',{photoId:'couple-01',text:'Not allowed'})).status,404);
 assert((await st(owner,'family')).body.items.some(x=>x.kind==='galleryComment'&&x.payload.text==='So much joy!'));
 assert(!(await st(owner,'couple')).body.items.some(x=>x.payload.text==='So much joy!'));
 const games=(await request('festiveState',{scope:'family'},family.cookie)).body.games;
 assert.equal(Object.keys(games).length,9);assert(games.pairs.board.length===10);assert(!games.love);
 assert.equal((await w(family,'family','game',{game:'scramble',answers:['chapati','christmas','family','nyama','gratitude']})).body.score,5);
 assert.equal((await w(family,'family','game',{game:'pairs',answers:[[0,0]]})).status,400);
 const groups=Object.values(games.pairs.board.reduce((a,x,i)=>{(a[x]||=[]).push(i);return a},{}));
 assert.equal((await w(family,'family','game',{game:'pairs',answers:groups})).body.score,5);
 assert.equal((await w(family,'family','game',{game:'pairs',answers:groups})).status,409);
 assert.equal((await w(partner,'couple','game',{game:'memories',answers:[1,0,2,0,2]})).status,400);
 assert.equal((await w(family,'family','game',{game:'memories',answers:[1,0,2,0,2]})).body.score,5);
 assert((await st(owner,'family')).body.standings.some(x=>x.name==='Gallery Cousin'&&x.wins>=3));
});

test('v3 gallery markup unlocks only the matching album and provides music and championship controls',async()=>{
 const vm=require('node:vm'),fs=require('node:fs'),F=require('../lib/festive'),G=require('../lib/gallery');
 const u=(await S.login({demo:'owner'})).user,v=(await S.login({demo:'partner'})).user;
 const els=new Map();const el=id=>{if(!els.has(id))els.set(id,{innerHTML:'',hidden:false,textContent:'',addEventListener(){},replaceChildren(){this.innerHTML=''},querySelector(){return null}});return els.get(id)};
 class AudioMock{constructor(){this.paused=true;this.volume=.45;this.currentTime=0}addEventListener(){} async play(){this.paused=false}pause(){this.paused=true}}
 let active=u;
 const ctx=vm.createContext({window:{HollyGreetings:require('../public/greetings.js'),matchMedia:()=>({matches:true})},user:null,view:'gallery',Audio:AudioMock,$:el,document:{addEventListener(){}},esc:x=>String(x??'').replace(/[<>&"']/g,'?'),api:async(action,b)=>{const st=await F.state(active,b.scope);return {photos:G.items(active,b.scope),items:st.items,standings:st.standings,games:Object.keys(st.games).length,year:st.year}},setInterval(){return 1},clearInterval(){},toast(){},encodeURIComponent,Date,Math});
 vm.runInContext(fs.readFileSync(require.resolve('../public/gallery.js'),'utf8'),ctx);
 ctx.window.Gallery.start(u);ctx.window.Gallery.open();await new Promise(r=>setTimeout(r,35));assert(el('galleryView').innerHTML.includes('Merry Christmas, Alexander!'));assert(el('galleryView').innerHTML.includes('PLAY BIG. WIN BIG!'));assert(el('galleryView').innerHTML.includes('9 GAME CHAMPIONSHIP'));assert(el('galleryThumbs').innerHTML.includes('family-16'));assert(!el('galleryThumbs').innerHTML.includes('couple-01'));assert(el('gallerySlide').innerHTML.includes('Mambrui'));
 active=v;ctx.window.Gallery.start(v);ctx.window.Gallery.open();await new Promise(r=>setTimeout(r,25));assert(el('galleryView').innerHTML.includes('Merry Christmas, Lilian!'));assert(el('gallerySlide').innerHTML.includes('Our little story'));assert(el('galleryThumbs').innerHTML.includes('couple-01'));assert(!el('galleryThumbs').innerHTML.includes('family-16'));ctx.window.Gallery.stop();
});

test('v4: warm named invitations, one use, canonical names and separate family access',async()=>{
 const owner=await request('login',{demo:'owner'}),partner=await request('login',{demo:'partner'});
 const names=['Mum','Dad','Martha','Wilfred'];
 assert.equal((await request('namedInvites',{names})).status,401);
 assert.equal((await request('namedInvites',{names},partner.cookie)).status,403);
 assert.equal((await request('namedInvites',{names:['Mum','Mum']},owner.cookie)).status,400);
 const first=await request('namedInvites',{names},owner.cookie);
 assert.equal(first.status,201);assert.equal(first.body.invitations.length,4);
 assert.equal(new Set(first.body.invitations.map(c=>c.code)).size,4);
 const prior=first.body.invitations.find(c=>c.label==='Mum');
 const replacement=await request('namedInvites',{names:['Mum']},owner.cookie);
 const mum=replacement.body.invitations[0];assert.notEqual(mum.code,prior.code);
 assert.equal((await request('invitePreview',{code:prior.code})).status,400);
 const preview=await request('invitePreview',{code:mum.code});
 assert.equal(preview.status,200);assert.equal(preview.body.invitation.label,'Mum');assert(preview.body.invitation.personalized);assert(!preview.body.invitation.code);
 assert.equal((await request('invitePreview',{code:'0'.repeat(40)})).status,400);
 const form={code:mum.code,display_name:'Martha',username:'mum_holly',password:'ChristmasTest123!'};
 assert.equal((await request('join',form)).status,400);
 const joined=await request('join',{...form,display_name:'mum'});
 assert.equal(joined.status,200);assert.equal(joined.body.user.display_name,'Mum');assert.equal(joined.body.user.role,'family');
 assert.equal((await request('join',{...form,display_name:'Mum',username:'mum_again'})).status,400);
 assert.equal((await request('invitePreview',{code:mum.code})).status,400);
 assert.deepEqual((await request('me',{},joined.cookie)).body.rooms,['family']);
 assert.equal((await request('sync',{room:'couple'},joined.cookie)).status,403);
 const skip=await request('namedInvites',{names:['Mum']},owner.cookie);
 assert.equal(skip.body.invitations[0].status,'joined');assert.equal(skip.body.invitations[0].code,undefined);
 const remaining=first.body.invitations.filter(x=>x.label!=='Mum');
 for(const card of remaining){
  const r=await request('invitePreview',{code:card.code});assert.equal(r.body.invitation.label,card.label);
  const claim=await request('join',{code:card.code,display_name:card.label,username:card.label.toLowerCase()+'_holly',password:'ChristmasTest123!'});
  assert.equal(claim.status,200);assert.equal(claim.body.user.display_name,card.label);
 }
 const history=await request('invites',{},owner.cookie);assert(history.body.invites.every(c=>!c.code&&!c.code_hash));
 const greetings=require('../public/greetings.js'),links=names.map(label=>({label,link:'https://example.invalid/#invite='+label}));
 assert.equal(new Set(names.map(greetings.wish)).size,4);
 const group=greetings.group(links);for(const card of links){assert(group.includes(card.label));assert(group.includes(card.link));assert(greetings.invitation(card.label,card.link).includes(card.link))}
 const signedIn=await request('login',{username:'mum_holly',password:'ChristmasTest123!'});assert.equal(signedIn.body.user.display_name,'Mum');
});
