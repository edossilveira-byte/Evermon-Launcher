'use strict'
const newsAPI=window.lunar,newsEl=id=>document.getElementById(id)
const newsState={packs:[],readPack:new Set(),loaded:false}
let newsRequestId=0,lastAppliedNewsRequest=0
const newsDate=new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})
function relativeTime(raw){
 const d=new Date(raw),ms=d.getTime()
 if(!Number.isFinite(ms))return 'data indisponível'
 const calendar=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'})
 const dateKey=value=>{
  const parts=Object.fromEntries(calendar.formatToParts(value).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]))
  return Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day))
 }
 const days=Math.floor(Math.max(0,dateKey(new Date())-dateKey(d))/86400000)
 if(days===0)return 'hoje';if(days===1)return 'ontem';if(days===2)return 'anteontem'
 if(days<30)return 'há '+days+' dias'
 const months=Math.floor(days/30)
 if(months<12)return 'há '+months+(months===1?' mês':' meses')
 const years=Math.floor(days/365)
 return 'há '+years+(years===1?' ano':' anos')
}
const create=(tag,cls,text)=>{
 const n=document.createElement(tag)
 if(cls)n.className=cls
 if(text!==undefined)n.textContent=String(text)
 return n
}
const labels={added:'Adicionado',removed:'Removido',updated:'Atualizado'}
const typeLabels={mods:'Mods',textures:'Texturas e recursos',shaders:'Shaders',configs:'Configurações',other:'Outros'}
function timeNode(raw){
 const label=create('time','news-when',relativeTime(raw))
 label.dateTime=raw
 label.title=newsDate.format(new Date(raw))
 return label
}
function article(title,body,date,accent=''){
 const el=create('article','news-card '+accent)
 const head=create('div','news-card-head')
 head.append(create('strong','',title),timeNode(date))
 el.append(head)
 if(body)el.append(create('p','news-body',body))
 return el
}
function renderChanges(){
 const feed=newsEl('changelogs-list')
 feed.replaceChildren()
 for(const update of newsState.packs){
  const heading=update.firstInstall?'Modpack instalado · '+update.version:'Modpack '+update.version
  const el=article(heading,update.firstInstall?'Instalação inicial do modpack.':'Atualizado de '+(update.previousVersion||'versão anterior')+' para '+update.version+'.',update.date)
  const ch=update.changes||{}
  if(ch.total){
   const counts=create('div','news-counts')
   for(const [type,group] of Object.entries(ch.counts||{})){
    const n=(group?.added||0)+(group?.removed||0)+(group?.updated||0)
    if(n)counts.append(create('span','news-pill', (typeLabels[type]||type)+': '+n))
   }
   el.append(counts)
   if(Array.isArray(ch.items)&&ch.items.length){
    const details=create('details','news-detail')
    const summary=create('summary','','Ver '+Math.min(ch.total,ch.items.length)+' alterações'+(ch.truncated?' (lista parcial)':''))
    const list=create('ul','news-changes')
    for(const item of ch.items){
     const li=create('li')
     li.append(create('span','news-action '+item.action,labels[item.action]||'Alterado'),create('span','news-path',item.path||'Arquivo'))
     list.append(li)
    }
    details.append(summary,list)
    el.append(details)
   }
  }else el.append(create('p','hint','Nenhum arquivo adicionado ou removido nesta versão.'))
  feed.append(el)
 }
 if(!feed.children.length)feed.append(create('p','hint','O histórico aparecerá quando o launcher instalar uma atualização do modpack.'))
}
function badge(){
 const unread=newsState.packs.filter(p=>!newsState.readPack.has(p.id)).length
 const b=newsEl('changelogs-badge')
 if(b)b.textContent=unread?String(Math.min(unread,99)):''
}
function renderNews(){renderChanges();badge()}
async function fetchNews(){
 const requestId=++newsRequestId
 let packs
 try{packs=await newsAPI?.packNews?.()}catch{packs=null}
 if(requestId<lastAppliedNewsRequest)return
 lastAppliedNewsRequest=requestId
 if(packs){
  newsState.packs=Array.isArray(packs.history)?packs.history:[]
  newsState.readPack=new Set((packs.notifications||[]).filter(n=>n.unread===false).map(n=>n.id))
 }
 newsState.loaded=true
 renderNews()
}
window.addEventListener('evermon:news-open',async e=>{
 if(e.detail?.view!=='changelogs')return
 await fetchNews()
 const ids=newsState.packs.filter(p=>!newsState.readPack.has(p.id)).map(p=>p.id)
 if(ids.length)await newsAPI?.markPackNewsRead?.(ids)
 await fetchNews()
})
if(newsAPI?.onNewsChanged)newsAPI.onNewsChanged(()=>fetchNews())
if(newsAPI)void fetchNews()
setInterval(()=>{if(newsState.loaded)document.querySelectorAll('.news-when').forEach(n=>n.textContent=relativeTime(n.dateTime))},60000)
