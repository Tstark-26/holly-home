const D=require('../lib/domain'),S=require('../lib/store'),F=require('../lib/festive'),G=require('../lib/gallery');
const fs=require('node:fs'),path=require('node:path');
const MAX=360000,COOKIE='holly_session',assets={portrait:'portrait.webp',card:'card.webp'};
function respond(res,status,json){res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.end(JSON.stringify(json))}
function sessionCookie(req,res,token,maxAge=2592000){const secure=Boolean(process.env.VERCEL)||String(req.headers['x-forwarded-proto'])==='https'||req.socket?.encrypted;res.setHeader('Set-Cookie',COOKIE+'='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+maxAge+(secure?'; Secure':''))}
function token(req){const v=String(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='));return v?v.slice(COOKIE.length+1):''}
async function read(req){if(req.body!==undefined){let b=req.body;if(typeof b==='string'){if(b.length>MAX)throw new D.AppError('Request too large.',413);try{b=JSON.parse(b)}catch{throw new D.AppError('Invalid request.')}}if(!b||typeof b!=='object'||Array.isArray(b)||JSON.stringify(b).length>MAX)throw new D.AppError('Invalid request.');return b}let chunks=[],n=0;for await(const c of req){n+=c.length;if(n>MAX)throw new D.AppError('Request too large.',413);chunks.push(c)}try{const b=JSON.parse(Buffer.concat(chunks).toString());if(!b||typeof b!=='object'||Array.isArray(b))throw Error();return b}catch{throw new D.AppError('Invalid request.')}}
module.exports=async function(req,res){try{const url=new URL(req.url||'/api','http://localhost');
 if(req.method==='GET'){
  const gal=url.searchParams.get('galleryPhoto');if(gal){const u=await S.authorize(token(req)),data=G.asset(u,gal);res.statusCode=200;res.setHeader('Content-Type','image/webp');res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Content-Type-Options','nosniff');res.end(data);return}
  const asset=url.searchParams.get('asset');if(asset){if(!Object.hasOwn(assets,asset))throw new D.AppError('Photo not found.',404);const u=await S.authorize(token(req));D.room(u,'couple');const f=path.join(__dirname,'..','private',assets[asset]);if(!fs.existsSync(f))throw new D.AppError('Photo missing.',404);res.statusCode=200;res.setHeader('Content-Type','image/webp');res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Content-Type-Options','nosniff');res.end(fs.readFileSync(f));return}
  return respond(res,200,await S.health());
 }
 if(req.method!=='POST'){res.setHeader('Allow','GET, POST');return respond(res,405,{error:'Method not allowed.'})}
 const origin=req.headers.origin;if(origin){let correct=false;try{correct=new URL(origin).host===req.headers.host}catch{}if(!correct)throw new D.AppError('Cross-origin request blocked.',403)}
 if(!String(req.headers['content-type']||'').includes('application/json'))throw new D.AppError('Use JSON.',415);
 const b=await read(req),action=b.action,t=token(req),ip=String(req.headers['x-vercel-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].slice(0,100);
 if(action==='login'||action==='join'){await S.limit(action,ip);const r=await (action==='login'?S.login(b):S.join(b));sessionCookie(req,res,r.token);return respond(res,200,{user:r.user,mode:S.mode()})}
 if(action==='invitePreview'){await S.limit(action,ip);return respond(res,200,{invitation:await S.previewInvite(b)})}
 if(action==='logout'){await S.signOut(t);sessionCookie(req,res,'',0);return respond(res,200,{ok:true})}
 const u=await S.authorize(t);
 if(action==='me')return respond(res,200,{user:u,mode:S.mode(),rooms:['couple','family'].filter(r=>D.canRoom(u,r))});
 if(action==='sync')return respond(res,200,{messages:await S.messages(u,b.room),user:u});
 if(action==='send'){await S.limit('send',u.id);return respond(res,201,{message:await S.send(u,b)})}
 if(action==='react'){await S.react(u,b);return respond(res,200,{ok:true})}
 if(action==='deleteMessage'){await S.removeMessage(u,b.id);return respond(res,200,{ok:true})}
 if(action==='galleryState'){const g=G.items(u,b.scope),f=await F.state(u,b.scope);return respond(res,200,{photos:g,items:f.items.filter(x=>['memory','galleryComment','galleryHeart'].includes(x.kind)),standings:f.standings,prize:f.items.find(x=>x.kind==='prize'&&x.payload.year===f.year),games:Object.keys(f.games).length,year:f.year});}
 if(action==='festiveState')return respond(res,200,await F.state(u,b.scope));
 if(action==='festiveWrite'){await S.limit('festive',u.id);return respond(res,201,await F.write(u,b));}
 if(action==='festivePhoto')return respond(res,200,await F.photo(u,b));
 if(action==='alerts')return respond(res,200,await F.alerts(u));
 if(action==='members')return respond(res,200,{members:await S.members(u)});
 if(action==='invite'){await S.limit('invite',u.id);return respond(res,201,{invite:await S.invite(u,b)})}
 if(action==='namedInvites'){await S.limit(action,u.id);return respond(res,201,{invitations:await S.namedInvites(u,b)})}
 if(action==='invites')return respond(res,200,{invites:await S.invites(u)});
 if(action==='revoke'){await S.revoke(u,b.id);return respond(res,200,{ok:true})}
 if(action==='removeMember'){await S.deactivate(u,b.id);return respond(res,200,{ok:true})}
 return respond(res,404,{error:'Unknown action.'})
 }catch(e){const known=e instanceof D.AppError;if(!known)console.error('Holly unexpected error:',e?.name||'Error');return respond(res,known?e.status:500,{error:known?e.message:'Something went wrong. Try again.',code:known?e.code||undefined:undefined})}};
