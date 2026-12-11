import {reactive} from 'vue'
import {Client,type Room} from '@colyseus/sdk'
import {z} from 'zod'
import {closedEvent,Login,SessionView,HttpErrorView,Characters,Games} from '../../../packages/contracts/src/index.ts'
import {Admission,Game,OwnerView,presets,sessionEvent,lobbyEvent,ackEvent,errorEvent,type Owner,type LobbyState} from '../../../packages/contracts/src/index.ts'

export const hub=reactive({initialized:false,loggedIn:false,busy:false,error:'',character:null as Owner|null,
  games:[] as z.infer<typeof Game>[],lobby:null as LobbyState|null,selfPlayerId:'',roomCode:''})
let csrf='',room:Room|undefined
const messages:Record<string,string>={
  UNAUTHENTICATED:'เซสชันสิ้นสุดแล้ว กรุณาเข้าใช้งานอีกครั้ง',
  IDENTITY_EXPIRED:'บัญชีทดสอบหมดอายุแล้ว กดเข้าใช้งานเพื่อเริ่มบัญชีใหม่',
  INVALID_REQUEST:'ข้อมูลไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง',
  REVISION_CONFLICT:'ตัวละครถูกแก้ไขในหน้าต่างอื่นแล้ว ตรวจสอบข้อมูลล่าสุดก่อนบันทึกอีกครั้ง',
  CHARACTER_EXISTS:'มีตัวละครอยู่แล้ว กรุณาโหลดหน้าใหม่',
  ALREADY_CONNECTED:'บัญชีนี้อยู่ในห้องหรือมีการจองแล้ว ปิดแท็บเดิมหรือรอ 15 วินาทีแล้วลองใหม่',
  ROOM_NOT_FOUND:'ไม่พบห้อง ตรวจสอบรหัสหรือขอรหัสใหม่จากเพื่อน',
  ROOM_FULL:'ห้องเต็มแล้ว ลองใช้รหัสห้องอื่น',
  SEAT_PENDING:'กำลังคืนที่นั่ง กรุณารอไม่เกิน 15 วินาทีแล้วลองใหม่',
  RATE_LIMITED:'ส่งคำขอถี่เกินไป กรุณารอสักครู่แล้วลองใหม่',
  DISCONNECTED:'การเชื่อมต่อห้องสิ้นสุดแล้ว กรุณาสร้างหรือเข้าห้องอีกครั้ง'
}
function clearRoom(){
  room=undefined
  hub.lobby=null
  hub.roomCode=''
  hub.selfPlayerId=''
}
function reset(){
  const previous=room
  clearRoom()
  void previous?.leave()
  csrf=''
  hub.loggedIn=false
  hub.character=null
  hub.games=[]
}
async function run(work:()=>Promise<void>){
  if(hub.busy)return false
  hub.busy=true
  hub.error=''
  try{await work();return true}
  catch(err){
    const code=err instanceof Error?err.message:''
    if(code==='UNAUTHENTICATED')reset()
    hub.error=messages[code]??'ติดต่อเซิร์ฟเวอร์ไม่ได้ ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง'
    return false
  }finally{hub.busy=false}
}
async function request(path:string,method='GET',body?:unknown){
  const response=await fetch(path,{method,credentials:'same-origin',signal:AbortSignal.timeout(8000),
    headers:method==='GET'?{}:{'Content-Type':'application/json','X-CSRF-Token':csrf,'Idempotency-Key':crypto.randomUUID(),
      ...(path==='/v1/dev/session'?{'X-Dev-Session':'1'}:{})},body:body===undefined?undefined:JSON.stringify(body)})
  if(response.status===204)return
  const data=await response.json()
  if(!response.ok)throw new Error(HttpErrorView.parse(data).code)
  return data
}
async function load(){
  const [characters,games]=await Promise.all([request('/v1/characters'),request('/v1/games')])
  hub.character=Characters.parse(characters).items[0]??null
  hub.games=Games.parse(games).items
  hub.loggedIn=true
}
export function init(){
  return run(async()=>{
    try{csrf=SessionView.parse(await request('/v1/session')).csrfToken;await load()}
    catch(err){if(!(err instanceof Error&&err.message==='UNAUTHENTICATED'))throw err;reset()}
    hub.initialized=true
  })
}
export function login(){
  return run(async()=>{csrf=Login.parse(await request('/v1/dev/session','POST',{})).csrfToken;await load()})
}
export function logout(){
  return run(async()=>{await request('/v1/session','DELETE');reset();hub.error=''})
}
export function save(displayName:string,index:number,expectedRevision?:number){
  return run(async()=>{
    const id=hub.character?.characterId
    try{
      const saved=await request('/v1/characters'+(id?'/'+id:''),id?'PUT':'POST',
        {displayName,appearance:presets[index],expectedRevision})
      hub.character=OwnerView.parse(saved)
    }catch(err){
      if(err instanceof Error&&['REVISION_CONFLICT','CHARACTER_EXISTS'].includes(err.message))await load()
      throw err
    }
  })
}
function waitFor<T>(promise:Promise<T>,timeout=6000){
  let timer:number
  return Promise.race([promise,new Promise<never>((_,reject)=>{
    timer=window.setTimeout(()=>reject(new Error('DISCONNECTED')),timeout)
  })]).finally(()=>clearTimeout(timer))
}
let pending:{id:string,resolve:()=>void,reject:(e:Error)=>void}|undefined
async function send(kind:string,payload:unknown){
  const r=room
  if(!r)throw new Error('DISCONNECTED')
  const id=crypto.randomUUID()
  try{
    await waitFor(new Promise<void>((resolve,reject)=>{
      pending={id,resolve,reject}
      r.send(kind,{protocolVersion:1,requestId:id,payload})
    }))
  }finally{pending=undefined}
}
async function enter(code?:string){
  const characterId=hub.character?.characterId
  const t=Admission.parse(await (code===undefined?request('/v1/rooms','POST',{gameId:hub.games[0].gameId,characterId}):
    request('/v1/rooms/join','POST',{code,characterId})))
  const seat=await request('/matchmake/joinById/'+t.roomId,'POST',{protocolVersion:1,admissionGrant:t.admissionGrant})
  const connection=new Client(location.origin).consumeSeatReservation(seat)
  let r:Room
  try{r=await waitFor(connection)}
  catch(err){void connection.then(stale=>stale.leave(),()=>{});throw err}
  room=r
  r.reconnection.enabled=false
  let revision=0
  r.onMessage('session.state',raw=>{
    const v=sessionEvent.parse(raw)
    if(room!==r||v.roomId!==t.roomId||v.roomRevision<revision)return
    revision=v.roomRevision
    hub.lobby=v.payload.lobby
    hub.selfPlayerId=v.payload.selfPlayerId
    hub.roomCode=v.payload.code??''
  })
  r.onMessage('lobby.state',raw=>{
    const v=lobbyEvent.parse(raw)
    if(room===r&&hub.lobby&&v.roomId===t.roomId&&v.roomRevision>=revision){
      revision=v.roomRevision
      hub.lobby=v.payload
    }
  })
  r.onMessage('ack',raw=>{
    const v=ackEvent.parse(raw)
    if(room===r&&v.roomId===t.roomId&&pending?.id===v.requestId)pending.resolve()
  })
  r.onMessage('error',raw=>{
    const v=errorEvent.parse(raw)
    if(room===r&&v.roomId===t.roomId&&pending&&pending.id===v.requestId)pending.reject(new Error(v.payload.code))
  })
  function disconnected(){
    if(room!==r)return
    pending?.reject(new Error('DISCONNECTED'))
    clearRoom()
    hub.error=messages.DISCONNECTED
  }
  r.onLeave(disconnected)
  r.onMessage('room.closed',raw=>{
    if(closedEvent.parse(raw).roomId===t.roomId)disconnected()
  })
  try{
    await send('session.sync',{})
    if(!hub.lobby)throw new Error('DISCONNECTED')
  }catch(err){clearRoom();void r.leave();throw err}
}
export const create=()=>run(()=>enter())
export const join=(code:string)=>run(()=>enter(code.trim().toUpperCase()))
export const setReady=(ready:boolean)=>run(()=>send('lobby.ready',{ready,
  revision:hub.lobby?.members.find(m=>m.playerId===hub.selfPlayerId)?.character.revision}))
export const leave=()=>run(async()=>{
  await send('room.leave',{})
  clearRoom()
  hub.error=''
})
