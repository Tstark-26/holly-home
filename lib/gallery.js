'use strict';
const fs=require('node:fs'),path=require('node:path'),D=require('./domain'),manifest=require('./gallery-manifest.json');
function items(u,s){D.room(u,s);return manifest.filter(x=>x.scope===s).map(({file,...x})=>x)}
function exists(s,id){return manifest.some(x=>x.scope===s&&x.id===id)}
function asset(u,id){const a=manifest.find(x=>x.id===id);if(!a)throw new D.AppError('Memory not found.',404);D.room(u,a.scope);const file=path.join(__dirname,'..','private','gallery',a.file);if(!fs.existsSync(file))throw new D.AppError('Memory not found.',404);return fs.readFileSync(file)}
module.exports={items,exists,asset}
