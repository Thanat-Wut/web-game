import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import { Client } from '@colyseus/sdk'
import { boot } from './fixture.mjs'

async function until(check, attempts = 150) {
  for (let i = 0; i < attempts; i++) {
    if (await check()) return
    await delay(20)
  }
  assert.fail('Expected network event did not arrive')
}

test('R00-R / real Colyseus HTTP + WebSocket', { timeout: 45000 }, async t => {
  const f = await boot()
  const { origin, red, blue, A, B, C, D, E } = f
  const open = new Set()
  t.after(async () => {
    await Promise.allSettled([...open].map(x => x.leave()))
    await f.stop()
  })
  const headers = u => u ? { cookie: u.cookie, origin, 'x-csrf-token': u.csrf } : { origin }
  async function post(user, path, body, expected, extra = {}) {
    const res = await fetch(origin + path, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(3000),
      headers: { ...headers(user), 'content-type': 'application/json', ...extra },
      body: JSON.stringify(body)
    })
    const data = await res.json()
    assert.equal(res.status, expected, path.split('/')[1] + ': ' + (data.code || 'unexpected success'))
    return data
  }
  const grant = (u, id, code = 200, mode = 'join') => post(u, '/proof/' + mode + '/' + id, {}, code)
  const exchange = (u, id, token, status = 200, extra) =>
    post(u, '/matchmake/joinById/' + id, { protocolVersion: 1, admissionGrant: token }, status, extra)
  const client = u => new Client(origin, { headers: { cookie: u.cookie, origin } })
  const msg = payload => ({ protocolVersion: 1, requestId: randomUUID(), payload })
  async function connect(user, seat) {
    const room = await client(user).consumeSeatReservation(seat)
    open.add(room)
    room.reconnection.enabled = false
    const events = []
    room.onMessage('*', (kind, body) => events.push({ kind, ...body }))
    room.send('session.sync', msg({}))
    await until(() => events.some(e => e.kind === 'session.state'))
    return { room, events, view: () => events.filter(x => x.kind === 'session.state').at(-1) }
  }
  async function enter(user, id) {
    const ticket = await grant(user, id)
    return connect(user, await exchange(user, id, ticket.admissionGrant))
  }
  async function rejectMessage(peer, type, payload) {
    const request = msg(payload)
    peer.room.send(type, request)
    await until(() => peer.events.some(e => e.kind === 'error' &&
      e.requestId === request.requestId && e.payload.code === 'INVALID_MESSAGE'))
  }
  let a, b, c
  await t.test('01 authorized player enters a private room', async () => {
    a = await enter(A, red)
    assert.equal(a.view().roomId, red)
    assert.equal(a.view().payload.selfPlayerId, A.playerId)
    assert.equal(f.count(red), 1)
  })
  await t.test('02 no authenticated session, no entry', async () => {
    await grant(null, red, 401)
    await exchange(null, red, randomUUID(), 401)
  })
  await t.test('03 forged grant rejected', async () => {
    assert.equal((await exchange(B, red, randomUUID(), 403)).code, 'BAD_GRANT')
  })
  await t.test('04 grant expires after advancing 15000 ms', async () => {
    const stale = await grant(B, red)
    f.advance(15000)
    assert.equal((await exchange(B, red, stale.admissionGrant, 403)).code, 'EXPIRED')
  })
  await t.test('05 unauthorized private entry and alternate routes denied', async () => {
    await grant(C, red, 403)
    await post(C, '/matchmake/create/proof', {}, 404)
    await post(C, '/matchmake/joinOrCreate/proof', {}, 404)
    const token = (await grant(B, red)).admissionGrant
    await exchange(C, red, token, 403)
    await exchange(B, blue, token, 403)
    await exchange(B, red, token, 403, { origin: 'http://127.0.0.1:1' })
    await exchange(B, red, token, 403, { 'x-csrf-token': randomUUID() })
    const seat = await exchange(B, red, token)
    await exchange(B, red, token, 403)
    const denied = f.denied()
    await assert.rejects(client(C).consumeSeatReservation(seat))
    assert.equal(f.denied(), denied + 1)
    assert.equal(f.count(red), 1)
    b = await connect(B, seat)
  })
  await t.test('06 spoofed playerId cannot act for another member', async () => {
    await rejectMessage(a, 'lobby.ready', { ready: true, revision: 1, playerId: B.playerId })
    assert.equal(f.ready(red, B), false)
  })
  await t.test('07 direct state, score and outcome writes denied', async () => {
    const before = f.snapshot(red)
    await rejectMessage(a, 'game.state', { winner: A.playerId, score: 99 })
    await rejectMessage(a, 'lobby.state', { ready: true })
    assert.deepEqual(f.snapshot(red), before)
  })
  await t.test('08 two occupied seats block third eligible player', async () => {
    assert.equal((await grant(D, red, 409)).code, 'ROOM_FULL')
    assert.equal(f.count(red), 2)
    assert.equal(await f.locked(red), true)
  })
  await t.test('09 malformed, unknown and old protocol messages rejected', async () => {
    await rejectMessage(a, 'lobby.ready', { ready: 'true', revision: 1 })
    await rejectMessage(a, 'unknown', {})
    await rejectMessage(a, 'session.sync', { '': 1 })
    const bad = { ...msg({}), protocolVersion: 2 }
    a.room.send('session.sync', bad)
    await until(() => a.events.some(e => e.requestId === bad.requestId && e.kind === 'error'))
    assert.equal(f.ready(red, A), false)
  })
  await t.test('10 stolen resume grant and native reconnect cannot take over', async () => {
    const native = b.room.reconnectionToken
    b.room.connection.close()
    open.delete(b.room)
    await until(() => f.reserved(B))
    await grant(D, red, 403, 'resume')
    await post(D, '/matchmake/reconnect/' + red, { reconnectionToken: native.split(':')[1] }, 404)
    const token = (await grant(B, red, 200, 'resume')).admissionGrant
    await exchange(D, red, token, 403)
    const seat = await exchange(B, red, token)
    const deniedBefore = f.denied()
    await assert.rejects(client(D).consumeSeatReservation(seat))
    assert.equal(f.denied(), deniedBefore + 1)
    b = await connect(B, seat)
    assert.equal(b.view().payload.selfPlayerId, B.playerId)
    assert.equal(f.count(red), 2)
    await exchange(B, red, token, 403)
    b.room.connection.close()
    open.delete(b.room)
    await until(() => f.reserved(B))
    const late = (await grant(B, red, 200, 'resume')).admissionGrant
    f.advance(14000)
    const unconfirmed = await client(B).consumeSeatReservation(await exchange(B, red, late))
    unconfirmed.reconnection.enabled = false
    open.add(unconfirmed)
    const originalDeadline = f.deadline(B)
    f.advance(1100)
    await until(() => f.waiting(B))
    open.delete(unconfirmed)
    assert.equal(f.deadline(B), originalDeadline)
    b = await connect(B, await exchange(B, red, (await grant(B, red, 200, 'resume')).admissionGrant))
    assert.equal(f.count(red), 2)
  })
  await t.test('11 duplicate, revocation before upgrade and expired grace rejected', async () => {
    await grant(A, red, 409)
    const token = (await grant(E, blue)).admissionGrant
    const seat = await exchange(E, blue, token)
    f.revoke(E)
    const deniedBefore = f.denied()
    await assert.rejects(client(E).consumeSeatReservation(seat))
    assert.equal(f.denied(), deniedBefore + 1)
    assert.equal(f.count(blue), 0)
    const expiredMember = B.playerId
    b.room.connection.close()
    open.delete(b.room)
    await until(() => f.reserved(B))
    f.advance(30000)
    await grant(B, red, 403, 'resume')
    assert.equal(f.reserved(B), false)
    b = await enter(B, red)
    assert.notEqual(b.view().payload.selfPlayerId, expiredMember)
    assert.ok(f.onlySeatIdInQuery())
  })
  await t.test('12 two rooms isolate membership and state', async () => {
    c = await enter(C, blue)
    assert.equal(c.view().roomId, blue)
    assert.deepEqual(c.view().payload.members.map(x => x.playerId), [C.playerId])
    const before = c.events.length
    a.room.send('lobby.ready', msg({ ready: true, revision: 1 }))
    await until(() => b.view().payload.members.some(x => x.playerId === A.playerId && x.ready))
    c.room.send('session.sync', msg({}))
    await until(() => c.events.length > before)
    assert.ok(c.events.every(x => x.roomId === blue && !JSON.stringify(x).includes(A.playerId)))
    assert.equal(f.ready(blue, C), false)
    const oldA = a.events.length, oldB = b.events.length
    c.room.send('lobby.ready', msg({ ready: true, revision: 1 }))
    await until(() => c.view().payload.members[0].ready)
    a.room.send('session.sync', msg({}))
    await until(() => a.events.length > oldA && b.events.length > oldB)
    for (const peer of [a, b]) {
      assert.ok(peer.events.every(x => x.roomId === red && !JSON.stringify(x).includes(C.playerId)))
      assert.deepEqual(peer.view().payload.members.map(m => m.playerId), [A.playerId, B.playerId])
    }
    assert.ok(c.events.every(x => !JSON.stringify(x).includes(B.playerId)))
    assert.equal(f.ready(red, B), false)
  })
  await t.test('13 two SDK clients converge after server-authorized ready changes', async () => {
    b.room.send('lobby.ready', msg({ ready: true, revision: 1 }))
    await until(() => [a,b].every(p => p.view().payload.members.length === 2 &&
      p.view().payload.members.every(x => x.ready)))
    assert.deepEqual(a.view().payload.members, b.view().payload.members)
    assert.deepEqual(f.snapshot(red), a.view().payload.members)
    assert.notEqual(a.view().payload.selfPlayerId, b.view().payload.selfPlayerId)
    // Revocation at the HTTP boundary doesn't reset Colyseus' own seat timer.
    assert.equal(await f.locked(blue), true)
    const started = performance.now()
    await until(async () => !(await f.locked(blue)), 900)
    assert.ok(performance.now() - started > 10000, 'native seat must use its own clock')
    assert.equal(f.count(blue), 1)
    const revoked = onceLeft(c.room)
    f.revoke(C)
    await revoked
    open.delete(c.room)
    assert.equal(f.count(blue), 0)
    await grant(C, blue, 401)
    assert.ok([a,b,c].every(p => !/cookie|csrf|admissionGrant|ownerAccountId|reconnectionToken/i.test(JSON.stringify(p.events))))
  })
})

function onceLeft(room) {
  return new Promise(resolve => room.onLeave.once(resolve))
}
