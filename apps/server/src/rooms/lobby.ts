import {randomUUID,randomInt,randomBytes,createHash} from 'node:crypto'
import type {Server} from 'node:http'
import {matchMaker,Room,type Client,type AuthContext} from '@colyseus/core'
import {WebSocketTransport} from '@colyseus/ws-transport'
import type {Identity,Session} from '../identity/sessions.ts'
import {fail,Limits,type Reply} from '../http/errors.ts'
import type {characters} from '../characters/store.ts'
import {Game,command,uuid,createRoom,joinRoom,grant,type Character,type Owner} from '../../../../packages/contracts/src/index.ts'
import {project} from '../../../../packages/character/src/index.ts'

export const catalog=Game.parse({gameId:'bomb-tag',title:'Bomb Tag',version:'0.1.0',minPlayers:2,maxPlayers:8,
  lobbyEnabled:true,playable:false,reason:'เปิดให้ทดลองห้องพัก ยังไม่เปิดให้เล่น'})
type Table={id:string,code:string,revision:number,slots:Set<Slot>,members:Slot[]}
type Slot={s:Session,table:Table,character:Character,playerId:string,ready:boolean,until:number,
  digest?:string,seat?:string,claimed?:boolean,socket?:Client,wipe:()=>void,
  invalid:number[],errors:number[],
  seen:Map<string,{fingerprint:string,until:number,error?:string}>,
  buckets:Map<string,{at:number,tokens:number}>}
const now=()=>performance.now()
const digest=(value:string)=>createHash('sha256').update(value).digest('hex')
// The pinned transport installs Colyseus' binary decoder during onConnection.
// Wrap that listener before the next I/O turn, so replay and malformed packets count too.
// With maxPayload 1024 the same bucket also caps input at 40 KiB/s, burst 10 KiB.
class GuardedTransport extends WebSocketTransport {
  protected override async onConnection(...args:Parameters<WebSocketTransport['onConnection']>){
    const [ws]=args
    await super.onConnection(...args)
    const listeners=ws.listeners('message')
    if(listeners.length!==1){ws.terminate();return}
    const decode=listeners[0] as (data:unknown,binary:boolean)=>void
    ws.removeListener('message',decode)
    let tokens=10,last=now(),closed=false
    ws.on('message',(data:unknown,binary:boolean)=>{
      if(closed)return
      const at=now()
      tokens=Math.min(10,tokens+(at-last)*0.04)
      last=at
      if(!binary||tokens<1){closed=true;ws.close(4008);return}
      tokens--
      decode.call(ws,data,binary)
    })
  }
}
function header(t:Table){return {protocolVersion:1,roomId:t.id,roomRevision:t.revision}}
function publish(t:Table){
  t.revision++
  const lobby={phase:'OPEN',gameId:catalog.gameId,hostPlayerId:t.members[0]?.playerId??null,canStart:false,
    members:t.members.map(({playerId,character,ready})=>({playerId,character,ready,connected:true,loaded:false}))}
  for(const member of t.members){
    member.socket?.send('session.state',{...header(t),payload:{selfPlayerId:member.playerId,lobby,
      ...(member===t.members[0]?{code:t.code}:{}),prepare:null,game:null,result:null,returnInMs:null}})
    member.socket?.send('lobby.state',{...header(t),payload:lobby})
  }
}
function allowed(q:Slot,kind:string){
  const key=['session.sync','lobby.ready','lobby.start'].includes(kind)?kind:'rest'
  const rate=key==='rest'?3:key==='lobby.ready'?2:1
  const at=now(), b=q.buckets.get(key)??{at,tokens:2*rate}
  const tokens=Math.min(2*rate,b.tokens+(at-b.at)*rate/1000)
  q.buckets.set(key,{at,tokens:Math.max(0,tokens-1)})
  return tokens>=1
}
export async function rooms(http:Server,auth:Identity,origin:()=>string,store:ReturnType<typeof characters>){
  const tables=new Map<string,Table>(), slots=new Map<string,Slot>(), seats=new Map<string,Slot>()
  const pending=new Set<string>(), limits=new Limits()
  function valid(q:Slot){return slots.get(q.s.owner)===q&&q.until>now()&&auth.live(q.s)}
  function release(q:Slot,disconnect=true){
    if(slots.get(q.s.owner)!==q)return
    slots.delete(q.s.owner)
    q.wipe()
    if(q.seat)seats.delete(q.seat)
    const t=q.table
    t.slots.delete(q)
    const index=t.members.indexOf(q)
    if(index!==-1)t.members.splice(index,1)
    if(disconnect)q.socket?.leave(4000)
    if(!t.slots.size){
      tables.delete(t.code)
      void matchMaker.getLocalRoomById(t.id)?.disconnect()
    }else if(index!==-1)publish(t)
  }
  function receive(client:Client,kind:string,raw:unknown){
    const q=client.auth as Slot
    if(!q||q.socket!==client||!valid(q))return client.leave(4001)
    const t=q.table
    const id=uuid.safeParse((raw as {requestId?:unknown})?.requestId).data
    const answer=(error?:string)=>{
      if(error){
        q.errors=q.errors.filter(t=>t>now()-1000)
        if(q.errors.length>=3)return
        q.errors.push(now())
      }
      client.send(error?'error':'ack',{...header(t),...(id?{requestId:id}:{}),
        payload:error?{code:error,...(error==='RATE_LIMITED'?{retryAfterMs:1000}:{})}:{accepted:true}})
    }
    const msg=command(kind,raw)
    if(!msg||!id){
      q.invalid=q.invalid.filter(t=>t>now()-10000)
      if(q.invalid.push(now())>=5)return release(q)
      return answer((raw as {protocolVersion?:unknown})?.protocolVersion!==1?'UNSUPPORTED_VERSION':'INVALID_REQUEST')
    }
    if(!allowed(q,kind))return answer('RATE_LIMITED')
    const fingerprint=JSON.stringify([kind,msg.payload])
    for(const [key,v] of q.seen)if(v.until<=now())q.seen.delete(key)
    const prior=q.seen.get(id)
    if(prior)return answer(prior.fingerprint===fingerprint?prior.error:'REQUEST_CONFLICT')
    if(q.seen.size>=512)return answer('RATE_LIMITED')
    let error:string|undefined
    if(kind==='session.sync'){
      if(!t.members.includes(q)){q.until=Infinity;t.members.push(q)}
      publish(t)
    }else if(!t.members.includes(q))error='SYNC_REQUIRED'
    else if(kind==='lobby.start')error=t.members[0]===q?'GAME_UNAVAILABLE':'FORBIDDEN'
    else if('ready' in msg.payload){
      if(msg.payload.revision!==q.character.revision)error='STALE_CHARACTER'
      else if(q.ready!==msg.payload.ready){q.ready=msg.payload.ready;publish(t)}
    }
    q.seen.set(id,{fingerprint,until:now()+60000,error})
    answer(error)
    if(kind==='room.leave'&&!error)release(q)
  }
  class LobbyRoom extends Room {
    async onCreate(){
      this.roomId=randomUUID()
      this.autoDispose=false
      this.maxClients=catalog.maxPlayers
      this.maxMessagesPerSecond=40
      this.seatReservationTimeout=15
      await this.setPrivate(true)
      this.onMessage('*',(client,kind,body)=>receive(client,String(kind),body))
    }
    onAuth(client:Client,_options:unknown,ctx:AuthContext){
      const q=seats.get(client.sessionId)
      if(!q?.claimed||q.table.id!==this.roomId||!valid(q)||auth.read(ctx.headers.get('cookie')??'')!==q.s)return false
      seats.delete(client.sessionId)
      return q
    }
    onJoin(client:Client){
      const q=client.auth as Slot
      if(!valid(q))return client.leave(4001)
      q.socket=client
    }
    onLeave(client:Client){
      const q=client.auth as Slot
      if(q?.socket===client)release(q,false)
    }
  }
  await matchMaker.setup()
  matchMaker.defineRoomType('lobby',LobbyRoom)
  await matchMaker.accept()
  const transport=new GuardedTransport({server:http,maxPayload:1024,perMessageDeflate:false,beforeUpgrade(req){
    try{
      const url=new URL(req.url), cookie=req.headers.get('cookie')
      const q=seats.get(url.searchParams.get('sessionId')??'')
      if(req.headers.get('origin')===origin()&&req.headers.get('host')===new URL(origin()).host&&
        url.searchParams.size===1&&q&&!q.claimed&&valid(q)&&cookie&&auth.read(cookie)===q.s&&
        url.pathname==='/'+matchMaker.processId+'/'+q.table.id){
        q.claimed=true
        q.until=Math.min(q.until,now()+5000)
        return
      }
    }catch{ /* Reject malformed upgrade without returning details. */ }
    return new Response(null,{status:403})
  }})
  const timer=setInterval(()=>{for(const q of slots.values())if(!valid(q))release(q)},100)
  async function admit(s:Session,creating:boolean,body:unknown):Promise<Reply>{
    const action=creating?'create':'join'
    limits.take(action,creating?15:50)
    s.limits.take(action,creating?3:10)
    const input=creating?createRoom.parse(body):joinRoom.parse(body)
    if('gameId' in input&&input.gameId!==catalog.gameId)fail(404,'GAME_UNAVAILABLE')
    if(slots.has(s.owner)||pending.has(s.owner))fail(409,'ALREADY_CONNECTED')
    pending.add(s.owner)
    try{
      const item=await store.get(s.owner,input.characterId)
      if(!item)fail(404,'NOT_FOUND')
      if(!auth.live(s))fail(401,'UNAUTHENTICATED')
      let table:Table
      if('code' in input){
        const found=tables.get(input.code)
        if(!found?.members.length)fail(404,'ROOM_NOT_FOUND')
        if(found.slots.size>=catalog.maxPlayers)fail(409,'ROOM_FULL')
        const native=matchMaker.getLocalRoomById(found.id)
        if(!native||native.locked)fail(409,'SEAT_PENDING')
        table=found
      }else{
        const {roomId:id}=await matchMaker.createRoom('lobby',{})
        if(!auth.live(s)){void matchMaker.getLocalRoomById(id)?.disconnect();fail(401,'UNAUTHENTICATED')}
        let code:string
        do{code=Array.from({length:10},()=>'0123456789ABCDEFGHJKMNPQRSTVWXYZ'[randomInt(32)]).join('')}while(tables.has(code))
        table={id,code,revision:0,members:[],slots:new Set()}
        tables.set(code,table)
      }
      const admissionGrant=randomBytes(32).toString('hex')
      const data={roomId:table.id,admissionGrant,expiresAt:new Date(Date.now()+15000).toISOString(),
        ...(creating?{code:table.code}:{})}
      const q:Slot={s,table,character:project(item),playerId:randomUUID(),ready:false,until:now()+15000,
        digest:digest(admissionGrant),seen:new Map(),buckets:new Map(),invalid:[],errors:[],
        wipe(){data.admissionGrant='';this.digest=undefined}}
      slots.set(s.owner,q)
      table.slots.add(q)
      return {status:creating?201:200,data,valid:()=>!!q.digest&&valid(q)}
    }finally{pending.delete(s.owner)}
  }
  async function exchange(s:Session,id:string,body:unknown){
    s.limits.take('exchange',20)
    const v=grant.parse(body),q=slots.get(s.owner)
    if(!q||q.s!==s||q.table.id!==id||!valid(q)||q.digest!==digest(v.admissionGrant))fail(403,'FORBIDDEN')
    q.wipe()
    let seat
    try{seat=await matchMaker.joinById(id,{})}
    catch{release(q);fail(409,'ROOM_FULL')}
    if(!valid(q)){release(q);fail(403,'FORBIDDEN')}
    q.seat=seat.sessionId
    seats.set(seat.sessionId,q)
    return {status:200,data:seat}
  }
  return {transport,admit,exchange,active:(s:Session)=>slots.get(s.owner)?.table.id??null,
    revoke(s:Session){const q=slots.get(s.owner);if(q?.s===s)release(q)},
    update(s:Session,item:Owner){
      const q=slots.get(s.owner)
      if(q&&item.revision>q.character.revision){q.character=project(item);q.ready=false;publish(q.table)}
    },
    async stop(){
      clearInterval(timer)
      for(const t of tables.values()){
        for(const member of t.members)member.socket?.send('room.closed',{...header(t),payload:{reason:'SHUTDOWN'}})
        t.members.length=0
      }
      for(const q of slots.values())release(q)
      await matchMaker.gracefullyShutdown()
    }
  }
}
