const crypto=require('node:crypto');
const {promisify}=require('node:util');
const scrypt=promisify(crypto.scrypt);
class AppError extends Error{constructor(message,status=400,code=''){super(message);this.status=status;this.code=code}}
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const random=(bytes=32)=>crypto.randomBytes(bytes).toString('hex');
const normalizeInvite=s=>String(s||'').trim().toLowerCase();
const rooms=['couple','family'];
const emojis=['❤️','😂','🎄','🫂','✨','👍'];
const userName=s=>{let v=String(s||'').trim().toLowerCase();if(!/^[a-z0-9_]{3,24}$/.test(v))throw new AppError('Choose a username of 3–24 letters, numbers or underscores.');return v};
const text=(s,max,min=1)=>{const v=typeof s==='string'?s.trim():'';if(v.length<min||v.length>max||/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(v))throw new AppError('Please check the length of your message or name.');return v};
const password=s=>{if(typeof s!=='string'||s.length<10||s.length>128)throw new AppError('Use a password of 10–128 characters.');return s};
async function hashPassword(p){const salt=random(16),key=await scrypt(password(p),salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024});return 'scrypt$'+salt+'$'+key.toString('hex')}
async function checkPassword(p,hash){if(typeof p!=='string'||p.length>128||!/^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/.test(hash||''))return false;const [,salt,key]=hash.split('$');const b=await scrypt(p,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024});return crypto.timingSafeEqual(b,Buffer.from(key,'hex'))}
function canRoom(user,room){return !!user&&user.active!==false&&rooms.includes(room)&&(room==='family'?['owner','family'].includes(user.role):['owner','partner'].includes(user.role))}
function room(user,r){if(!canRoom(user,r))throw new AppError('That conversation is private.',403);return r}
function owner(user){if(!user||user.role!=='owner'||user.active===false)throw new AppError('Only the family host can manage invitations.',403)}
function uuid(s){if(typeof s!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(s))throw new AppError('Invalid record.');return s}
function publicUser(u){return {id:u.id,username:u.username,display_name:u.role==='owner'?'Alexander':u.display_name,role:u.role}}
module.exports={AppError,sha,random,normalizeInvite,userName,text,password,hashPassword,checkPassword,canRoom,room,owner,uuid,publicUser,emojis};
