'use strict'
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path')
const {createHash}=require('node:crypto')
const {diff,createPackNews}=require('../app/lunar/pack-news.cjs')
const hash=v=>createHash('sha256').update(v).digest('hex')
async function fixture(t){
 const dir=await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(),'floas-news-')))
 t.after(()=>fs.rm(dir,{recursive:true,force:true}))
 return dir
}
test('changelog groups mod, texture and config changes with paths',()=>{
 const changed=diff([{path:'mods/A.jar',sha256:hash('a')},{path:'mods/B.jar',sha256:hash('b')},{path:'resourcepacks/Lux.zip',sha256:hash('r')}],
 [{path:'mods/B.jar',sha256:hash('b2')},{path:'mods/C.jar',sha256:hash('c')},{path:'resourcepacks/Lux.zip',sha256:hash('r')},{path:'config/graphics.toml',sha256:hash('g')}])
 assert.equal(changed.total,4)
 assert.equal(changed.counts.mods.added,1)
 assert.equal(changed.counts.mods.removed,1)
 assert.equal(changed.counts.mods.updated,1)
 assert.equal(changed.counts.configs.added,1)
 assert.equal(changed.items.find(x=>x.path==='mods/A.jar').action,'removed')
})
test('changelog persists one entry per release after successful installation and read state',async t=>{
 const dir=await fixture(t),service=createPackNews(dir)
 const a=await service.record({previousVersion:'1.0.6',version:'1.0.7',
  before:[{path:'mods/Touch.jar',sha256:hash('t')}],after:[],source:'channel'})
 assert.equal(a.changes.items[0].action,'removed')
 assert.equal((await service.read()).notifications[0].unread,true)
 await service.markRead([a.id])
 assert.equal((await createPackNews(dir).read()).notifications[0].unread,false)
 assert.equal(await service.record({previousVersion:'1.0.6',version:'1.0.7',before:[],after:[],source:'channel'}),null)
})
