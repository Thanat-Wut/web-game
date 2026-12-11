import { createServer, type IncomingMessage } from 'node:http'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import {database} from './db/pool.ts'
import {identities} from './identity/sessions.ts'
import {characters} from './characters/store.ts'
import {fail,HttpError,Limits,type Reply} from './http/errors.ts'
import {health} from './http/health.ts'
import {rooms,catalog} from './rooms/lobby.ts'

async function parseBody(req:IncomingMessage){
  if(req.headers['content-type']?.split(';')[0]!=='application/json')fail(400,'INVALID_REQUEST')
  const chunks:Buffer[]=[]
  let bytes=0
  for await(const chunk of req){
    bytes+=chunk.length
    if(bytes>8192)fail(413,'PAYLOAD_TOO_LARGE')
    chunks.push(chunk)
  }
  try{return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown}
  catch{fail(400,'INVALID_REQUEST')}
}
export async function boot(port:number){
  const pool=await database()
  const store=characters(pool)
  const limits=new Limits()
  const auth=identities(pool,s=>lobby.revoke(s))
  let origin=''
  const http=createServer(async(req,res)=>{
    const requestId=randomUUID()
    res.setHeader('X-Request-Id',requestId)
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Content-Type','application/json')
    function reply({status,data}:Reply){
      res.writeHead(status).end(data===undefined?undefined:JSON.stringify(data))
    }
    try{
      const path=req.url??'', method=req.method, h=req.headers
      if(req.socket.remoteAddress!=='127.0.0.1'||h.host!==new URL(origin).host||
        ((method!=='GET'||h.origin!==undefined)&&h.origin!==origin))fail(403,'FORBIDDEN')
      if(method==='GET'&&path==='/health')return reply({status:200,data:health()})
      if(method==='GET'&&(path==='/'||/^\/assets\/[a-zA-Z0-9_-]+\.(js|css|svg)$/.test(path))){
        const file=path==='/'?'/index.html':path
        const bytes=await readFile('apps/web/dist'+file).catch(()=>fail(404,'NOT_FOUND'))
        res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' "+origin.replace('http:','ws:')+"; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
        res.setHeader('Referrer-Policy','no-referrer')
        res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.svg')?'image/svg+xml':'text/html; charset=utf-8')
        res.end(bytes)
        return
      }
      if(method==='POST'&&path==='/v1/dev/session'){
        if(h['x-dev-session']!=='1')fail(403,'FORBIDDEN')
        limits.take('dev',10)
        z.strictObject({}).parse(await parseBody(req))
        const session=await auth.login(h.cookie,res)
        return reply({status:200,data:{csrfToken:session.csrf}})
      }
      const s=auth.read(h.cookie)
      if(method!=='GET'&&h['x-csrf-token']!==s.csrf)fail(403,'FORBIDDEN')
      const character=/^\/v1\/characters\/([^/]+)$/.exec(path)?.[1]
      if(method==='GET'){
        s.limits.take('read',120)
        if(path==='/v1/session')return reply({status:200,data:{authenticated:true,csrfToken:s.csrf,activeRoomId:lobby.active(s)}})
        if(path==='/v1/games')return reply({status:200,data:{items:[catalog]}})
        if(character)return reply({status:200,data:await store.get(s.owner,character)})
        if(path==='/v1/characters'){
          const item=await store.get(s.owner)
          return reply({status:200,data:{items:item?[item]:[]}})
        }
      }
      if(method==='POST'&&(path==='/v1/rooms'||path==='/v1/rooms/join')){
        const body=await parseBody(req)
        return reply(await auth.once(s,method+path,h['idempotency-key'],body,()=>lobby.admit(s,path==='/v1/rooms',body)))
      }
      const target=/^\/matchmake\/joinById\/([a-f0-9-]+)$/.exec(path)?.[1]
      if(method==='POST'&&target)return reply(await lobby.exchange(s,target,await parseBody(req)))
      if(method==='DELETE'&&path==='/v1/session'){
        await auth.logout(s,res)
        return reply({status:204})
      }
      if((method==='POST'&&path==='/v1/characters')||(method==='PUT'&&character)){
        const body=await parseBody(req)
        return reply(await auth.once(s,method+path,h['idempotency-key'],body,async()=>{
          s.limits.take('write',10)
          const data=await store.save(s.owner,character,body)
          lobby.update(s,data)
          return {status:character?200:201,data}
        }))
      }
      fail(404,'NOT_FOUND')
    }catch(err){
      const e=err instanceof HttpError?err:err instanceof z.ZodError?new HttpError(400,'INVALID_REQUEST'):new HttpError(503,'UNAVAILABLE')
      if(e.status===429)res.setHeader('Retry-After','60')
      if(e.status===503)console.error('UNAVAILABLE',requestId)
      reply({status:e.status,data:{code:e.message,requestId}})
    }
  })
  const lobby:Awaited<ReturnType<typeof rooms>>=await rooms(http,auth,()=>origin,store)
  lobby.transport.listen(port,'127.0.0.1')
  await once(http,'listening')
  const address=http.address()
  if(!address||typeof address==='string')throw new Error('Invalid loopback listener')
  origin='http://127.0.0.1:'+address.port
  return {origin, async close(){
    auth.dispose()
    await lobby.stop()
    const closed=once(http,'close')
    lobby.transport.shutdown()
    await closed
    await pool.end()
  }}
}
