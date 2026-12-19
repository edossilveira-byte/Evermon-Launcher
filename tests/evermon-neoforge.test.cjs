'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const {MC,_internal:{neoforgeVersion,minecraftMeta,neoPrefix}}=require('../app/lunar/native-runtime.cjs')
const signal=new AbortController().signal
const reply=body=>new Response(body,{status:200})

test('Minecraft 1.21.1 usa NeoForge 21.1.x',()=>{
    assert.equal(MC,'1.21.1');assert.equal(neoPrefix(),'21.1.')
})
test('"latest" escolhe o NeoForge estável mais novo da linha 21.1 e respeita a versão já fixada',async()=>{
    const urls=[]
    const xml='<metadata><versioning><versions><version>21.0.167</version><version>21.1.9</version><version>21.1.100</version><version>21.1.77</version><version>21.1.101-beta</version><version>21.4.150</version></versions></versioning></metadata>'
    const fetchImpl=async url=>{urls.push(url);return reply(xml)}
    assert.equal(await neoforgeVersion({},{signal,fetchImpl}),'21.1.100')
    assert.deepEqual(urls,['https://maven.neoforged.net/releases/net/neoforged/neoforge/maven-metadata.xml'])
    assert.equal(await neoforgeVersion({minecraft:'1.21.1',neoforge:'21.1.50'},{signal,fetchImpl:assert.fail}),'21.1.50')
    await assert.rejects(neoforgeVersion({},{signal,fetchImpl:assert.fail,cacheOnly:true}),/cache local/)
})
test('versão do Minecraft vem do manifesto oficial da Mojang com SHA-1',async()=>{
    const sha='a'.repeat(40)
    const manifest={versions:[{id:'1.21',sha1:'b'.repeat(40),url:'https://piston-meta.mojang.com/v1/packages/'+'b'.repeat(40)+'/1.21.json'},
        {id:'1.21.1',sha1:sha,url:'https://piston-meta.mojang.com/v1/packages/'+sha+'/1.21.1.json'}]}
    assert.equal(await minecraftMeta({},{signal,fetchImpl:async()=>reply(JSON.stringify(manifest))}),sha)
    assert.equal(await minecraftMeta({minecraft:'1.21.1',minecraftSha1:sha},{signal,fetchImpl:assert.fail}),sha)
    const evil={versions:[{id:'1.21.1',sha1:sha,url:'https://evil.example.com/'+sha+'/1.21.1.json'}]}
    await assert.rejects(minecraftMeta({},{signal,fetchImpl:async()=>reply(JSON.stringify(evil))}))
})
