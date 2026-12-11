import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {join} from 'node:path'
import process from 'node:process'
import {setTimeout,clearTimeout} from 'node:timers'
import {URL} from 'node:url'
const {fetch}=globalThis
import {setTimeout as delay} from 'node:timers/promises'

const {chromium}=createRequire(import.meta.url)(process.env.HUB_PLAYWRIGHT_PATH||'@playwright/test')
const origin='http://127.0.0.1:3100'
const edge=!!process.env.HUB_EDGE||['ProgramFiles','ProgramFiles(x86)','LOCALAPPDATA'].some(key=>
  process.env[key]&&existsSync(join(process.env[key],'Microsoft/Edge/Application/msedge.exe')))
async function start(){
  const proc=fork('dist/apps/server/src/main.js',[],{windowsHide:true,stdio:['ignore','pipe','inherit','ipc']})
  try{
    await Promise.race([once(proc.stdout,'data'),once(proc,'exit').then(()=>{throw Error('Server exited before readiness')}),
      delay(10000,null,{ref:false}).then(()=>{throw Error('Server readiness timeout')})])
    assert.deepEqual(await (await fetch(origin+'/health')).json(),{ok:true})
    return async()=>{
      if(proc.exitCode!==null)return
      const exit=once(proc,'exit')
      proc.send('stop')
      const fallback=setTimeout(()=>proc.kill(),5000)
      const [code]=await exit
      clearTimeout(fallback)
      assert.equal(code,0)
    }
  }catch(err){proc.kill();throw err}
}
for(const channel of edge?['chromium','msedge']:['chromium']){
  test(channel+' · two independent profiles, lobby lifecycle and restart',{timeout:90000},async t=>{
    const browser=await chromium.launch(channel==='msedge'?{channel}:{})
    t.diagnostic(browser.version())
    let stop
    try{
      stop=await start()
      const failures=[],queries=[]
      async function page(){
        const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
        const p=await context.newPage()
        p.setDefaultTimeout(7000)
        p.on('pageerror',e=>failures.push(e.name))
        p.on('websocket',ws=>queries.push([...new URL(ws.url()).searchParams.keys()]))
        await p.goto(origin)
        return p
      }
      const [a,b]=await Promise.all([page(),page()])
      const id=(p,name)=>p.getByTestId(name)
      const click=(p,name)=>id(p,name).click()
      const visible=(p,name)=>id(p,name).waitFor({state:'visible'})
      const shot=async(p,name)=>{
        if(channel==='chromium'&&process.env.HUB_SCREENSHOTS==='1'){
          await p.screenshot({path:'docs/evidence/R01/'+name+'.png',animations:'disabled',fullPage:true,
            mask:[id(p,'room-code')],maskColor:'#52467d'})
        }
      }
      await visible(a,'login')
      await shot(a,'home')
      await a.context().setOffline(true)
      await click(a,'login')
      await visible(a,'error')
      assert.equal(await id(a,'login').isEnabled(),true)
      await a.context().setOffline(false)
      async function register(p,name,index){
        await id(p,'login').press('Enter')
        await id(p,'name').fill(name)
        await click(p,'preset-'+index)
        if(index===0)await shot(p,'character')
        await click(p,'save')
        await visible(p,'create')
        await p.reload()
        assert.equal(await id(p,'display-name').innerText(),name)
        assert.equal(await id(p,'revision').innerText(),'1')
      }
      await Promise.all([register(a,'Mali',0),register(b,'Natee',1)])
      const getCharacter=async p=>(await (await p.request.get(origin+'/v1/characters')).json()).items[0]
      const [a1,b1]=await Promise.all([getCharacter(a),getCharacter(b)])
      assert.notEqual(a1.characterId,b1.characterId)
      assert.equal((await b.request.get(origin+'/v1/characters/'+a1.characterId)).status(),404)
      const stale=await a.context().newPage()
      await stale.goto(origin)
      await click(stale,'edit')
      await click(a,'edit')
      await id(a,'name').fill('Mali Sky')
      await click(a,'preset-1')
      await click(a,'save')
      assert.equal(await id(a,'revision').innerText(),'2')
      await id(stale,'name').fill('Old draft')
      await click(stale,'save')
      assert.match(await id(stale,'error').innerText(),/หน้าต่างอื่น/)
      assert.equal(await id(stale,'name').inputValue(),'Old draft')
      await stale.close()
      const saved=await getCharacter(a)
      assert.equal(saved.appearance.outfit.topId,'top-coral')
      assert.equal(saved.characterId,a1.characterId)
      await click(a,'edit')
      await click(a,'preset-0')
      await click(a,'save')
      assert.equal(await id(a,'revision').innerText(),'3')
      const latest=await getCharacter(a)
      assert.equal(latest.appearance.outfit.topId,'top-teal')
      await shot(a,'library')
      await a.setViewportSize({width:900,height:720})
      assert.equal(await a.evaluate(()=>globalThis.document.documentElement.scrollWidth<=globalThis.innerWidth),true)
      await a.setViewportSize({width:1440,height:900})
      await click(a,'create')
      const code=await id(a,'room-code').innerText()
      assert.equal(code.length,10)
      async function joinRoom(value){
        await id(b,'code-input').fill(value)
        await click(b,'join')
      }
      await joinRoom('0000000000')
      assert.match(await id(b,'error').innerText(),/ไม่พบห้อง/)
      await joinRoom(code.toLowerCase())
      for(const p of [a,b]){
        await id(p,'member').nth(1).waitFor()
        assert.equal(await id(p,'member').count(),2)
        assert.match(await id(p,'member').nth(0).innerText(),/Mali Sky/)
        assert.match(await id(p,'member').nth(1).innerText(),/Natee/)
        assert.equal(await id(p,'member').nth(1).getAttribute('data-top'),'top-coral')
        assert.equal(await id(p,'start').isDisabled(),true)
      }
      assert.equal(await id(b,'room-code').count(),0)
      await click(b,'ready')
      await a.locator('[data-ready=true][data-self=false]').waitFor()
      await b.locator('[data-ready=true][data-self=true]').waitFor()
      await shot(a,'lobby')
      await click(b,'ready')
      await a.locator('[data-ready=false][data-self=false]').waitFor()
      await click(a,'leave')
      await b.locator('[data-host=true][data-self=true]').waitFor()
      assert.equal(await id(b,'room-code').innerText(),code)
      await click(b,'leave')
      await joinRoom(code)
      assert.match(await id(b,'error').innerText(),/ไม่พบห้อง/)
      await click(a,'create')
      await visible(a,'room-code')
      await stop()
      await visible(a,'error')
      stop=await start()
      await a.reload()
      await click(a,'login')
      await visible(a,'create')
      assert.deepEqual(await getCharacter(a),latest)
      await b.reload()
      await click(b,'login')
      await visible(b,'create')
      assert.deepEqual(await getCharacter(b),b1)
      await click(b,'edit')
      await id(b,'name').fill('<img src=x onerror=x>')
      await click(b,'save')
      assert.equal(await id(b,'display-name').innerText(),'<img src=x onerror=x>')
      assert.equal(await id(b,'display-name').locator('img').count(),0)
      assert.equal(await id(a,'display-name').innerText(),'Mali Sky')
      assert.equal(await id(a,'member').count(),0)
      assert.deepEqual(queries,[['sessionId'],['sessionId'],['sessionId']])
      assert.deepEqual(failures,[])
      await click(a,'logout')
      await visible(a,'login')
      assert.equal((await a.request.get(origin+'/v1/session')).status(),401)
    }finally{
      await browser.close()
      await stop?.()
    }
  })
}
