import {randomBytes, randomUUID, createHmac} from 'node:crypto'
import type {Pool} from 'pg'
import type { ServerResponse } from 'node:http'
import {fail,Limits,type Reply} from '../http/errors.ts'
import {localConfig} from '../db/pool.ts'
import {uuid} from '../../../../packages/contracts/src/index.ts'

const token=()=>randomBytes(32).toString('hex')
function cookie(raw:string|undefined,name:string){
  const values=(raw??'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(name+'='))
  if(values.length>1)fail(401,'UNAUTHENTICATED')
  return values[0]?.slice(name.length+1)
}
type RecordEntry={fingerprint:string,until:number,promise:Promise<Reply>,complete:boolean}
export type Session={owner:string,key:string,credential:string,csrf:string,until:number,last:number,
  ledger:Map<string,RecordEntry>,limits:Limits}
function cookies(res:ServerResponse,session='',dev=''){
  const flags='; HttpOnly; SameSite=Strict'
  res.setHeader('Set-Cookie',['hub_sid='+session+'; Path=/; Max-Age='+(session?28800:0)+flags,
    'hub_dev='+dev+'; Path=/v1/dev; Max-Age='+(dev?86400:0)+flags])
}
export function identities(pool:Pool,onRevoke:(s:Session)=>void){
  const secret=localConfig().session
  const hash=(v:string)=>createHmac('sha256',secret).update(v).digest('hex')
  const sessions=new Map<string,Session>()
  function revoke(s:Session){
    sessions.delete(s.key)
    s.ledger.clear()
    onRevoke(s)
  }
  function live(s:Session){
    if(sessions.get(s.key)!==s)return false
    const t=performance.now()
    if(t>=s.until||t-s.last>=1800000){revoke(s);return false}
    return true
  }
  const sweep=setInterval(()=>{for(const s of sessions.values())live(s)},1000)
  function read(raw:string|undefined){
    const s=sessions.get(hash(cookie(raw,'hub_sid')??''))
    if(!s||!live(s))fail(401,'UNAUTHENTICATED')
    s.last=performance.now()
    return s
  }
  async function login(raw:string|undefined,res:ServerResponse){
    const prior=cookie(raw,'hub_dev')
    const dev=prior??token(), credential=hash(dev)
    let owner:string
    if(prior!==undefined){
      const {rows:[row]}=await pool.query(`SELECT account_id FROM dev_credentials JOIN accounts USING(account_id)
        WHERE digest=$1 AND expires_at>now() AND status='active'`,[credential])
      if(!row){cookies(res);fail(401,'IDENTITY_EXPIRED')}
      owner=row.account_id
      for(const s of sessions.values())if(s.owner===owner)revoke(s)
    }else{
      owner=randomUUID()
      await pool.query(`WITH a AS (INSERT INTO accounts(account_id,issuer,subject)
       VALUES($1,'local-dev',$2) RETURNING account_id)
       INSERT INTO dev_credentials(digest,account_id,expires_at) SELECT $3,account_id,now()+interval '24 hours' FROM a`,
       [owner,randomUUID(),credential])
    }
    const sid=token(), t=performance.now()
    const s:Session={owner,key:hash(sid),credential,csrf:token(),last:t,until:t+28800000,ledger:new Map(),limits:new Limits()}
    sessions.set(s.key,s)
    cookies(res,sid,dev)
    return s
  }
  async function logout(s:Session,res:ServerResponse){
    await pool.query('DELETE FROM dev_credentials WHERE digest=$1',[s.credential])
    for(const active of sessions.values())if(active.owner===s.owner)revoke(active)
    cookies(res)
  }
  async function once(s:Session,action:string,key:unknown,body:unknown,work:()=>Promise<Reply>){
    if(!live(s))fail(401,'UNAUTHENTICATED')
    const t=performance.now(), id=action+':'+uuid.parse(key), fingerprint=hash(JSON.stringify(body))
    for(const [k,record] of s.ledger)if(record.complete&&record.until<=t)s.ledger.delete(k)
    const prior=s.ledger.get(id)
    if(prior){
      if(prior.fingerprint!==fingerprint)fail(409,'IDEMPOTENCY_CONFLICT')
      const response=await prior.promise
      if(response.valid&&!response.valid())fail(409,'GRANT_EXPIRED')
      return response
    }
    if(s.ledger.size>=128)fail(429,'RATE_LIMITED')
    const record={fingerprint,until:t+120000,promise:Promise.resolve().then(work),complete:false}
    s.ledger.set(id,record)
    try{return await record.promise}finally{record.complete=true}
  }
  return {login,logout,read,live,once,dispose:()=>clearInterval(sweep)}
}
export type Identity=ReturnType<typeof identities>
