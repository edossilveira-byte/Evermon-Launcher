'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os')
const {createAccountService}=require('../app/lunar/account.cjs')
const {offlineUuid}=require('../app/lunar/local-identities.cjs')
const noNetwork=async()=>assert.fail('a conta offline não deve acessar a rede')
async function directory(t){const d=await fs.mkdtemp(path.join(os.tmpdir(),'evermon-offline-'));t.after(()=>fs.rm(d,{recursive:true,force:true}));return d}
async function client(t,dir){const c=createAccountService({dataDir:dir,fetchImpl:noNetwork});await c.init();t.after(()=>c.dispose());return c}

test('UUID preserva o algoritmo Java e a caixa canônica',()=>{
 assert.equal(offlineUuid('Notch'),'b50ad385-829d-3141-a216-7e7d7539ba7f');assert.equal(offlineUuid('Steve'),'5627dd98-e6be-3c21-b8a8-e92344183641')
 assert.equal(offlineUuid('Alex'),'36532b5e-c442-3dbb-a24c-c7e55d0f979a');assert.notEqual(offlineUuid('Notch'),offlineUuid('notch'))
})
test('nickname offline entra sem rede, gera sessão local e fica salvo neste computador',async t=>{
 const dir=await directory(t),a=await client(t,dir)
 const r=await a.localProfile('login',{name:'Ash_Ketch'});assert(r.ok,r.message)
 assert.equal(r.provider,'lunar');assert.equal(r.displayName,'Ash_Ketch')
 const s=a.getGameSession();assert.equal(s.mode,'local');assert.equal(s.name,'Ash_Ketch');assert.equal(s.uuid,offlineUuid('Ash_Ketch'))
 assert.deepEqual(a.accountState().localProfiles.map(p=>p.username),['Ash_Ketch'])
 const saved=await fs.readFile(path.join(dir,'lunar-account-history.json'),'utf8')
 assert(!saved.includes(s.sessionId))
})
test('ao reabrir, o último nickname offline é restaurado; sair e remover não deixam sessão',async t=>{
 const dir=await directory(t),a=await client(t,dir)
 assert((await a.localProfile('login',{name:'Misty_QA'})).ok);a.dispose()
 const b=await client(t,dir);assert.equal(b.getGameSession()?.name,'Misty_QA')
 b.signOut();assert.equal(b.getGameSession(),null)
 const id=b.accountState().localProfiles[0].id
 assert((await b.localProfile('login',{id})).ok);assert.equal(b.getGameSession().name,'Misty_QA')
 assert((await b.localProfile('remove',{id})).ok);assert.equal(b.getGameSession(),null)
 assert.deepEqual(b.accountState().localProfiles,[]);b.dispose()
 const c=await client(t,dir);assert.equal(c.getGameSession(),null)
})
test('nickname inválido ou dados extras são recusados',async t=>{
 const a=await client(t,await directory(t))
 for(const payload of [{name:'ab'},{name:'com espaço'},{name:'x'.repeat(17)},{name:'Ok_Name',password:'x'},{},{id:'lunar:ninguem'}]){
  assert.equal((await a.localProfile('login',payload)).ok,false,JSON.stringify(payload))
 }
 assert.equal((await a.localProfile('create',{name:'Brock_QA'})).ok,false)
 assert.equal(a.getGameSession(),null)
})
