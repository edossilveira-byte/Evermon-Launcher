'use strict'

const fs=require('node:fs'),path=require('node:path'),{randomBytes}=require('node:crypto')
const {validName}=require('./local-identities.cjs')
const idFor=name=>'lunar:'+name.toLowerCase()

// Offline nicknames saved on this computer. They are only used for offline (non-Microsoft) play.
function historyStore(dir){
    const file=dir&&path.join(dir,'lunar-account-history.json'),blank=()=>({names:[],lastSelection:null})
    let state=blank()
    if(file){try{const st=fs.lstatSync(file);if(!st.isFile()||st.size>16384)throw Error()
        const raw=JSON.parse(fs.readFileSync(file,'utf8'))
        if(raw.version!==1||!Array.isArray(raw.names)||raw.names.length>16||!raw.names.every(validName))throw Error()
        const names=[...new Map(raw.names.map(n=>[idFor(n),n])).values()],last=raw.lastSelection
        state={names,lastSelection:last?.type==='microsoft'?{type:'microsoft'}:last?.type==='lunar'&&names.some(n=>idFor(n)===last.id)?{type:'lunar',id:last.id}:null}
    }catch{ /* Missing or invalid hints must not prevent online authentication. */ }}
    function remember(name){
        state=name?{names:[name,...state.names.filter(n=>idFor(n)!==idFor(name))].slice(0,16),lastSelection:{type:'lunar',id:idFor(name)}}:
            {...state,lastSelection:{type:'microsoft'}}
        if(file){const tmp=file+'.'+randomBytes(12).toString('hex')+'.tmp'
            try{fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(tmp,JSON.stringify({version:1,...state}),{flag:'wx',mode:0o600});fs.renameSync(tmp,file)}
            catch{try{fs.unlinkSync(tmp)}catch{}}}
    }
    function forgetName(name){
        state={names:state.names.filter(n=>idFor(n)!==idFor(name)),lastSelection:state.lastSelection?.type==='lunar'&&state.lastSelection.id===idFor(name)?null:state.lastSelection}
        if(file){const tmp=file+'.'+randomBytes(12).toString('hex')+'.tmp'
            try{fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(tmp,JSON.stringify({version:1,...state}),{flag:'wx',mode:0o600});fs.renameSync(tmp,file)}
            catch{try{fs.unlinkSync(tmp)}catch{}}}
    }
    return {remember,forget:forgetName,names:()=>state.names.slice(),last:()=>state.lastSelection?{...state.lastSelection}:null}
}
module.exports={historyStore,idFor,validName}
