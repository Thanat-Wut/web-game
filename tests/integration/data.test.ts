import {expect,test} from 'vitest'
import { randomUUID } from 'node:crypto'
import { Browser } from './client.ts'
import { boot } from '../../apps/server/src/server.ts'
import { presets } from '../../packages/contracts/src/index.ts'

test('session, ownership, validation, atomic writes and restart against PostgreSQL',async()=>{
  let server=await boot(0)
  const a=new Browser(server.origin), b=new Browser(server.origin)
  try {
    expect((await a.request('/v1/characters')).status).toBe(401)
    expect((await a.request('/v1/session','GET',undefined,{Cookie:'hub_sid='+randomUUID()})).status).toBe(401)
    expect((await a.request('/v1/dev/session','POST',{}, {Origin:'http://127.0.0.1:1'})).status).toBe(403)
    const first=await a.register('มะลิ')
    const other=await b.register('นที',1)
    expect(first.characterId).not.toBe(other.characterId)
    const path='/v1/characters/'+first.characterId
    const edit={displayName:'Mali',appearance:presets[1],expectedRevision:1}
    expect((await b.request(path)).status).toBe(404)
    expect((await b.request(path,'PUT',edit)).status).toBe(404)
    expect((await a.request(path,'PUT',edit,{'X-CSRF-Token':'bad'})).status).toBe(403)
    expect((await a.request(path,'PUT',{...edit,appearance:{...presets[1],hairId:'bad'}})).status).toBe(422)
    expect((await a.request(path,'PUT',{...edit,appearance:{...presets[1],bodyId:'https://invalid.example'}})).status).toBe(422)
    expect((await a.request(path,'PUT',{...edit,ownerAccountId:other.characterId})).status).toBe(400)
    expect((await a.request(path,'PUT',{...edit,expectedRevision:'1'})).status).toBe(400)
    expect((await a.request(path)).data).toEqual(first)
    const ids=[randomUUID(),randomUUID()]
    const updates=await Promise.all(ids.map(key=>a.request(path,'PUT',edit,{'Idempotency-Key':key})))
    expect(updates.map(x=>x.status).sort()).toEqual([200,409])
    const win=updates.findIndex(x=>x.status===200)
    const key={'Idempotency-Key':ids[win]}
    expect((await a.request(path,'PUT',edit,key)).data.revision).toBe(2)
    expect((await a.request(path,'PUT',{...edit,displayName:'Other'},key)).data.code).toBe('IDEMPOTENCY_CONFLICT')
    await server.close()
    server=await boot(0)
    a.base=server.origin
    expect((await a.request('/v1/session')).status).toBe(401)
    expect((await a.login()).status).toBe(200)
    expect((await a.request(path)).data).toEqual(updates[win].data)
    expect((await a.request('/v1/session','DELETE')).status).toBe(204)
    expect((await a.request(path)).status).toBe(401)
  } finally {await server.close()}
})
