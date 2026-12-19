'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os')
const {randomBytes,createCipheriv,createDecipheriv}=require('node:crypto')
const {createAccountService}=require('../app/lunar/account.cjs')
const {offlineUuid}=require('../app/lunar/local-identities.cjs')
const {MONTH}=require('../app/lunar/session-vault.cjs')
const clientId='52a394c2-2284-4a97-ad09-3d6b46bdf5e4',file='lunar-remember-v1.bin'
const endpoint='https://offline.invalid/'
async function fixture(t){
    const dataDir=await fs.mkdtemp(path.join(os.tmpdir(),'lunar-session-qa-'))
    t.after(()=>fs.rm(dataDir,{recursive:true,force:true}))
    const key=randomBytes(32)
    // Unit-test keychain; Windows integration uses Electron's actual DPAPI backend.
    const safeStorage={isAsyncEncryptionAvailable:async()=>true,getSelectedStorageBackend:()=> 'gnome_libsecret',
        encryptStringAsync:async value=>{
            const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv)
            const ct=Buffer.concat([cipher.update(value,'utf8'),cipher.final()])
            return Buffer.concat([iv,cipher.getAuthTag(),ct])
        },decryptStringAsync:async bytes=>{
            const decipher=createDecipheriv('aes-256-gcm',key,bytes.subarray(0,12));decipher.setAuthTag(bytes.subarray(12,28))
            return {result:Buffer.concat([decipher.update(bytes.subarray(28)),decipher.final()]).toString('utf8')}
        }}
    const record=new Map(),queries=[],now={ms:Date.now()},mode={offline:false,noTicket:false}
    const password=randomBytes(18).toString('hex'),username='Luna_QA',uuid=offlineUuid(username)
    async function lunarFetch(url,req){
        const action=url.slice(endpoint.length);assert.equal(url,endpoint+action);queries.push(action)
        assert.equal(req.redirect,'error');assert.equal(req.method,'POST')
        if(mode.offline)throw Error('offline')
        if(action==='login'){
            const p=JSON.parse(req.body);if(p.password!==password)return new Response(null,{status:401})
            assert.equal(p.username,username)
            const identity={username,uuid}
            if(p.remember&&!mode.noTicket){
                const sessionToken=randomBytes(32).toString('base64url'),expiresAt=now.ms+MONTH
                record.set(sessionToken,{...identity,expiresAt});return Response.json({...identity,sessionToken,expiresAt})
            }
            return Response.json(identity)
        }
        const token=req.headers.Authorization.slice('Bearer '.length);assert.equal(req.body,undefined)
        assert.equal(req.headers.Authorization,'Bearer '+token)
        if(action==='logout'){record.delete(token);return new Response(null,{status:204})}
        assert.equal(action,'session');const info=record.get(token)
        return info&&info.expiresAt>now.ms?Response.json(info):new Response(null,{status:401})
    }
    function create(overrides={}){
        const service=createAccountService({dataDir,clientId,safeStorage,lunarFetch,now:()=>now.ms,
            nativeTransport:async()=>assert.fail('unexpected prompt'),fetchImpl:async()=>assert.fail('unexpected Microsoft call'),...overrides})
        t.after(()=>service.dispose());return service
    }
    const read=()=>fs.readFile(path.join(dataDir,file)),login=(a,remember)=>a.localProfile('login',{name:username,password,remember})
    return {create,read,record,safeStorage,lunarFetch,queries,dataDir,now,mode,username,password,login}
}
test('Microsoft: pede offline_access só ao lembrar, renova sem janela e reconfirma licença/perfil; segredo nunca sai no estado da conta/JVM',async t=>{
    const f=await fixture(t),tokens=[],grants=[],profile='1'.repeat(32)
    let failGrant=false,license=true
    async function fetchImpl(url,req){
        if(url.endsWith('/token')){
            grants.push(req.body.get('grant_type'))
            assert.equal(req.body.get('scope'),'XboxLive.signin offline_access')
            if(req.body.get('grant_type')==='refresh_token'){
                assert.equal(req.body.get('refresh_token'),tokens.at(-1))
                if(failGrant)return Response.json({error:'invalid_grant'},{status:400})
            }
            const refresh_token=randomBytes(24).toString('base64url');tokens.push(refresh_token)
            return Response.json({access_token:'access-fixture',refresh_token,token_type:'Bearer'})
        }
        if(url.includes('user.auth.'))return Response.json({Token:'xbox'})
        if(url.includes('xsts.auth.'))return Response.json({Token:'xsts',DisplayClaims:{xui:[{uhs:'123'}]}})
        if(url.endsWith('/login_with_xbox'))return Response.json({access_token:'mc',expires_in:3600})
        if(url.endsWith('/mcstore'))return Response.json({items:license?[{name:'game_minecraft'}]:[]})
        assert(url.endsWith('/minecraft/profile'));return Response.json({id:profile,name:'Microsoft_QA'})
    }
    const a=f.create({fetchImpl,nativeTransport:async({authorizeUrl,redirect})=>{
        assert.equal(new URL(authorizeUrl).searchParams.get('scope'),'XboxLive.signin offline_access');return {code:'test-code',redirect}
    }})
    await a.init();assert((await a.signIn(true)).ok);a.dispose()
    const b=f.create({fetchImpl});await b.init();assert.equal(b.getGameSession().name,'Microsoft_QA')
    const readToken=async()=>JSON.parse((await f.safeStorage.decryptStringAsync(await f.read())).result).token
    assert.equal(await readToken(),tokens[1]);assert.notEqual(tokens[1],tokens[0])
    assert.deepEqual(grants,['authorization_code','refresh_token'])
    for(const state of [b.accountState(),b.getGameSession()])for(const token of tokens)assert(!JSON.stringify(state).includes(token))
    b.dispose();failGrant=true;const c=f.create({fetchImpl});await c.init()
    assert(!c.accountState().signedIn);await assert.rejects(f.read(),{code:'ENOENT'})
    failGrant=false;license=false
    const d=f.create({fetchImpl,nativeTransport:async({redirect})=>({redirect,code:'qa'})});await d.init();assert(!(await d.signIn(true)).ok);await assert.rejects(f.read(),{code:'ENOENT'})
})
