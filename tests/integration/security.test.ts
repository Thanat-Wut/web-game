import {test,expect} from 'vitest'
import {Client} from '@colyseus/sdk'
import {matchMaker} from '@colyseus/core'
import {randomUUID} from 'node:crypto'
import {Browser} from './client.ts'
import {boot} from '../../apps/server/src/server.ts'
import {Admission,sessionEvent} from '../../packages/contracts/src/index.ts'
import {request} from 'node:http'

test('upgrade revocation, sync timeout, cross-room isolation, malformed and flooded connections',async()=>{
  const server=await boot(0)
  const origin=server.origin
  async function pilot(name:string){
    const u=new Browser(origin)
    const {characterId}=await u.register(name)
    const sdk=new Client(origin,{headers:{cookie:u.cookie(),origin}})
    const create=async()=>Admission.parse((await u.request('/v1/rooms','POST',{gameId:'bomb-tag',characterId})).data)
    const reserve=async()=>{
      const t=await create()
      const path='/matchmake/joinById/'+t.roomId, body={protocolVersion:1,admissionGrant:t.admissionGrant}
      expect((await u.request(path,'POST',body,{'X-CSRF-Token':'invalid'})).status).toBe(403)
      const results=await Promise.all([u.request(path,'POST',body),u.request(path,'POST',body)])
      expect(results.map(v=>v.status).sort()).toEqual([200,403])
      return results.find(v=>v.status===200)!.data
    }
    async function open(sync=true){
      const r=await sdk.consumeSeatReservation(await reserve())
      r.reconnection.enabled=false
      const events:string[]=[],errors:string[]=[]
      let closed=false
      r.onLeave(()=>{closed=true})
      r.onMessage('*',(kind,v)=>{
        if(kind==='session.state')events.push(sessionEvent.parse(v).payload.lobby.members.map(m=>m.character.displayName).join())
        if(kind==='error')errors.push(v.payload.code)
      })
      const send=(protocolVersion:number)=>r.send('session.sync',{requestId:randomUUID(),protocolVersion,payload:{}})
      if(sync){send(1);await expect.poll(()=>events.length).toBe(1)}
      return {r,events,errors,send,closed:()=>closed}
    }
    return {u,sdk,reserve,open}
  }
  try{
    const [a,b,c,d]=await Promise.all(['A','B','C','D'].map(pilot))
    const forged=await new Promise(resolve=>{
      request(origin+'/health',{headers:{Host:'invalid.example'}},res=>{res.resume();resolve(res.statusCode)}).end()
    })
    expect(forged).toBe(403)
    for(const endpoint of ['create/lobby','joinOrCreate/lobby','reconnect/invalid','join/lobby']){
      expect((await a.u.request('/matchmake/'+endpoint,'POST',{})).status).toBe(404)
    }
    const ticket=await a.reserve()
    await a.u.request('/v1/session','DELETE')
    await expect(a.sdk.consumeSeatReservation(ticket)).rejects.toBeDefined()
    const idle=await b.open(false)
    const stable=await c.open()
    const attacker=await d.open()
    for(let i=0;i<5;i++)attacker.send(9)
    await expect.poll(attacker.closed,{timeout:1500}).toBe(true)
    expect(attacker.errors[0]).toBe('UNSUPPORTED_VERSION')
    expect(attacker.errors.length).toBeLessThanOrEqual(3)
    const flood=await d.open()
    for(let i=0;i<30;i++)flood.send(1)
    await expect.poll(flood.closed,{timeout:1500}).toBe(true)
    await expect.poll(idle.closed,{timeout:6500}).toBe(true)
    expect(idle.events).toEqual([])
    expect(stable.events).toEqual(['C'])
    stable.send(1)
    await expect.poll(()=>stable.events).toEqual(['C','C'])
    await stable.r.leave()
    await expect.poll(async()=>(await matchMaker.query({name:'lobby'})).length).toBe(0)
  }finally{await server.close()}
})
