import {test,expect} from 'vitest'
import {randomUUID} from 'node:crypto'
import {setTimeout as delay} from 'node:timers/promises'
import {Client} from '@colyseus/sdk'
import {boot} from '../../apps/server/src/server.ts'
import {Browser} from './client.ts'
import {Admission,sessionEvent,lobbyEvent,errorEvent,ackEvent} from '../../packages/contracts/src/index.ts'

test('private admission, cookie-bound upgrade, authoritative roster, capacity, expiry and revocation',async()=>{
  const server=await boot(0)
  const base=server.origin
  const users=Array.from({length:9},()=>new Browser(base))
  const [a,b,c]=users
  const sdk=(u:Browser,origin=base)=>new Client(base,{headers:{cookie:u.cookie(),origin}})
  type Ticket=ReturnType<typeof Admission.parse>
  const exchange=(u:Browser,t:Ticket)=>u.request('/matchmake/joinById/'+t.roomId,'POST',{protocolVersion:1,admissionGrant:t.admissionGrant})
  async function connect(u:Browser,t:Ticket,attack=false){
    const res=await exchange(u,t)
    expect(res.status).toBe(200)
    if(attack){
      expect((await exchange(u,t)).status).toBe(403)
      await expect(sdk(c).consumeSeatReservation(res.data)).rejects.toBeDefined()
      await expect(sdk(u,'https://invalid.example').consumeSeatReservation(res.data)).rejects.toBeDefined()
    }
    const r=await sdk(u).consumeSeatReservation(res.data)
    r.reconnection.enabled=false
    const states:ReturnType<typeof sessionEvent.parse>[]=[]
    const updates:ReturnType<typeof lobbyEvent.parse>[]=[]
    const errors:string[]=[],acks:string[]=[]
    r.onMessage('session.state',v=>states.push(sessionEvent.parse(v)))
    r.onMessage('lobby.state',v=>updates.push(lobbyEvent.parse(v)))
    r.onMessage('error',v=>errors.push(errorEvent.parse(v).payload.code))
    r.onMessage('ack',v=>acks.push(ackEvent.parse(v).requestId))
    function send(kind:string,payload:unknown,requestId=randomUUID()){
      r.send(kind,{protocolVersion:1,payload,requestId})
      return requestId
    }
    send('session.sync',{})
    await expect.poll(()=>states.length).toBeGreaterThan(0)
    return {r,states,updates,errors,acks,send}
  }
  try{
    const ids=(await Promise.all(users.map((u,i)=>u.register('Pilot'+i,i%2)))).map(v=>v.characterId)
    const body={gameId:'bomb-tag',characterId:ids[0]}
    expect((await b.request('/v1/rooms','POST',body)).status).toBe(404)
    const key={'Idempotency-Key':randomUUID()}
    const t=Admission.parse((await a.request('/v1/rooms','POST',body,key)).data)
    expect((await a.request('/v1/rooms','POST',body,key)).data).toEqual(t)
    const join=(i:number,code=t.code)=>users[i].request('/v1/rooms/join','POST',{characterId:ids[i],code})
    expect((await join(1)).status).toBe(404)
    expect((await join(1)).data.code).toBe('ROOM_NOT_FOUND')
    expect((await exchange(c,t)).status).toBe(403)
    const host=await connect(a,t,true)
    expect((await b.request('/v1/rooms/join','POST',{characterId:ids[0],code:t.code})).status).toBe(404)
    expect((await a.request('/v1/rooms','POST',body,key)).status).toBe(409)
    expect((await join(1,'AAAAAAAAAA')).status).toBe(404)
    const guest=await connect(b,Admission.parse((await join(1)).data))
    expect(guest.states[0].payload.code).toBeUndefined()
    expect(guest.states[0].payload.lobby.members.map(m=>m.character.characterId)).toEqual(ids.slice(0,2))
    guest.send('lobby.start',{roomRevision:1})
    host.send('lobby.start',{roomRevision:1})
    await expect.poll(()=>guest.errors).toContain('FORBIDDEN')
    await expect.poll(()=>host.errors).toContain('GAME_UNAVAILABLE')
    const rid=guest.send('lobby.ready',{revision:1,ready:true})
    guest.send('lobby.ready',{revision:1,ready:true},rid)
    guest.send('lobby.ready',{revision:1,ready:false},rid)
    await expect.poll(()=>guest.errors).toContain('REQUEST_CONFLICT')
    expect(guest.acks.filter(x=>x===rid)).toHaveLength(2)
    await expect.poll(()=>host.updates.at(-1)?.payload.members[1]?.ready).toBe(true)
    const abandoned=Admission.parse((await join(2)).data)
    const issued=performance.now()
    await delay(2200)
    const seat=await exchange(c,abandoned)
    expect(seat.status).toBe(200)
    for(let i=3;i<8;i++)await connect(users[i],Admission.parse((await join(i)).data))
    expect((await join(8)).data.code).toBe('ROOM_FULL')
    await delay(15400-(performance.now()-issued))
    expect((await join(8)).data.code).toBe('SEAT_PENDING')
    await expect(sdk(c).consumeSeatReservation(seat.data)).rejects.toBeDefined()
    await delay(2300)
    const race=await Promise.all([join(8),join(2)])
    expect(race.map(res=>res.status).sort()).toEqual([200,409])
    const winner=race[0].status===200?8:2, loser=winner===8?2:8
    await connect(users[winner],Admission.parse(race.find(res=>res.status===200)!.data))
    await expect.poll(()=>host.updates.at(-1)?.payload.members.length).toBe(8)
    expect((await join(loser)).data.code).toBe('ROOM_FULL')
    await a.request('/v1/session','DELETE')
    await expect.poll(()=>guest.states.at(-1)?.payload.code).toBe(t.code)
    expect(guest.states.at(-1)?.payload.lobby.hostPlayerId).toBe(guest.states[0].payload.selfPlayerId)
    await Promise.all(users.slice(2).filter(u=>u!==users[loser]).map(u=>u.request('/v1/session','DELETE')))
    guest.send('room.leave',{})
    await expect.poll(async()=>(await b.request('/v1/session')).data.activeRoomId).toBeNull()
    expect((await join(loser)).status).toBe(404)
  }finally{await server.close()}
})
