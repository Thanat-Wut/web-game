// Loopback-only experiment. No account API, persistence, game, or production login.
import { createServer } from 'node:http'
import { randomBytes, randomUUID, createHash } from 'node:crypto'
import { once } from 'node:events'
import { Room, matchMaker } from '@colyseus/core'
import { WebSocketTransport } from '@colyseus/ws-transport'

const random = () => randomBytes(32).toString('hex')
const hash = x => createHash('sha256').update(x).digest('hex')
function keys(x, expected) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return false
  const required = expected ? expected.split(',') : []
  return Object.keys(x).length === required.length && required.every(k => Object.hasOwn(x, k))
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

export async function boot() {
  let origin, offset = 0, denied = 0
  const now = () => performance.now() + offset
  const sessions = new Map(), tickets = new Map(), seats = new Map()
  const slots = new Map(), allowed = new Map(), queryKeys = []
  function user() {
    const identity = { cookie: 'proof=' + random(), csrf: random() }
    sessions.set(identity.cookie, identity)
    return identity
  }
  const [A,B,C,D,E] = Array.from({ length: 5 }, user)
  const live = u => u && sessions.get(u.cookie) === u
  const inRoom = id => [...slots.values()].filter(s => s.id === id)
  const snapshot = id => inRoom(id).filter(s => s.connected)
    .map(s => ({ playerId: s.user.playerId, ready: s.ready }))
  function expire() {
    for (const [u,s] of slots) {
      if (s.connected || s.until > now()) continue
      // A socket that missed sync must not erase or extend its original reservation.
      if (!s.grace || s.grace <= now()) slots.delete(u)
      if (s.socket) s.socket.leave(4002)
    }
  }
  class Proof extends Room {
    async onCreate() {
      this.roomId = randomUUID()
      this.maxClients = 2
      this.autoDispose = false
      this.seatReservationTimeout = 15
      await this.setPrivate(true)
      this.onMessage('*', (client, kind, body) => {
        expire()
        const s = client.auth
        if (!s || !live(s.user) || slots.get(s.user) !== s || s.socket !== client) {
          client.leave(4001)
          return
        }
        const valid = keys(body, 'payload,protocolVersion,requestId') && body.protocolVersion === 1 &&
          typeof body.requestId === 'string' && uuid.test(body.requestId)
        if (valid && kind === 'session.sync' && keys(body.payload, '')) {
          s.connected = true
          // The ticket has been consumed. A later drop starts a separate grace period.
          s.pending = 0
          s.grace = 0
          s.until = Infinity
          this.publish()
        } else if (valid && s.connected && kind === 'lobby.ready' &&
          keys(body.payload, 'ready,revision') && typeof body.payload.ready === 'boolean' &&
          body.payload.revision === 1) {
          s.ready = body.payload.ready
          this.publish()
        } else {
          client.send('error', { protocolVersion: 1, roomId: this.roomId,
            requestId: body?.requestId, payload: { code: 'INVALID_MESSAGE' } })
        }
      })
    }
    onAuth(client, options, context) {
      const q = seats.get(client.sessionId)
      if (!q?.claimed || q.until <= now() || q.slot.id !== this.roomId ||
          sessions.get(context.headers.get('cookie')) !== q.slot.user ||
          slots.get(q.slot.user) !== q.slot) return false
      seats.delete(client.sessionId)
      return q.slot
    }
    onJoin(client) {
      const s = client.auth
      s.socket = client
      s.until = Math.min(now() + 5000, s.pending, s.until)
      const timer = setTimeout(() => {
        if (s.socket === client && !s.connected) client.leave(4002)
      }, Math.max(1, Math.ceil(s.until - now())))
      timer.unref()
    }
    publish() {
      for (const s of inRoom(this.roomId)) {
        if (!s.connected || !live(s.user)) continue
        s.socket.send('session.state', { protocolVersion: 1, roomId: this.roomId,
          payload: { selfPlayerId: s.user.playerId, members: snapshot(this.roomId) } })
      }
    }
    onLeave(client, code) {
      const s = client.auth
      if (!s || s.socket !== client || slots.get(s.user) !== s) return
      if (code === 4000 || !live(s.user) || (!s.connected && !s.grace)) {
        slots.delete(s.user)
      } else {
        if (s.connected) s.grace = now() + 30000
        s.pending = 0
        s.until = s.grace
        s.socket = null
        s.connected = s.ready = false
      }
      this.publish()
    }
  }

  // Only the explicitly guarded HTTP routes below can reach the matchmaker.
  await matchMaker.setup()
  matchMaker.defineRoomType('proof', Proof)
  await matchMaker.accept()
  const red = (await matchMaker.createRoom('proof', {})).roomId
  const blue = (await matchMaker.createRoom('proof', {})).roomId
  allowed.set(red, new Set([A,B,D]))
  allowed.set(blue, new Set([C,E]))
  const http = createServer(async (req, res) => {
    function reply(status, data) {
      res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' })
      res.end(JSON.stringify(typeof data === 'string' ? {code: data} : data))
    }
    try {
      expire()
      const u = sessions.get(req.headers.cookie)
      if (!u) return reply(401, 'NO_SESSION')
      if (req.method !== 'POST' || req.headers.origin !== origin ||
        req.headers.host !== new URL(origin).host || req.headers['x-csrf-token'] !== u.csrf ||
        req.headers['content-type'] !== 'application/json') return reply(403, 'FORBIDDEN')
      const parts = /^\/(proof\/join|proof\/resume|matchmake\/joinById)\/([a-f0-9-]+)$/.exec(req.url)
      if (!parts) return reply(404, 'UNAVAILABLE')
      const [,path,id] = parts
      let text = ''
      for await (const chunk of req) {
        if (Buffer.byteLength(text) + chunk.length > 1024) return reply(413, 'SIZE')
        text += chunk
      }
      let body
      try { body = JSON.parse(text) } catch { return reply(400, 'JSON') }
      if (path !== 'matchmake/joinById') {
        if (!keys(body, '') || !allowed.get(id)?.has(u)) return reply(403, 'FORBIDDEN')
        let s = slots.get(u)
        if (path === 'proof/resume') {
          if (!s?.grace || s.connected || s.socket || s.id !== id || s.grace <= now() ||
              s.pending > now()) return reply(403, 'NO_RESERVATION')
        } else {
          if (s) return reply(409, 'DUPLICATE')
          if (inRoom(id).length >= 2) return reply(409, 'ROOM_FULL')
          // Only resume retains a previous membership ID.
          u.playerId = randomUUID()
          s = { user: u, id, connected: false, ready: false, until: now() + 15000 }
          slots.set(u, s)
        }
        const admissionGrant = random()
        s.pending = Math.min(now() + 15000, s.until)
        tickets.set(hash(admissionGrant), { slot: s, until: s.pending })
        return reply(200, { roomId: id, admissionGrant })
      }
      if (!keys(body, 'admissionGrant,protocolVersion') || body.protocolVersion !== 1 ||
          typeof body.admissionGrant !== 'string') return reply(400, 'INVALID')
      const key = hash(body.admissionGrant), q = tickets.get(key)
      if (!q || q.slot.user !== u || q.slot.id !== id) return reply(403, 'BAD_GRANT')
      tickets.delete(key)
      if (q.until <= now() || slots.get(u) !== q.slot) return reply(403, 'EXPIRED')
      const seat = await matchMaker.joinById(id, {})
      seats.set(seat.sessionId, q)
      return reply(200, seat)
    } catch {
      reply(500, 'FIXTURE_FAILURE')
    }
  })
  const transport = new WebSocketTransport({
    server: http, maxPayload: 1024, perMessageDeflate: false,
    beforeUpgrade(req) {
      const url = new URL(req.url)
      const names = [...url.searchParams.keys()]
      queryKeys.push(names)
      const q = seats.get(url.searchParams.get('sessionId'))
      const u = sessions.get(req.headers.get('cookie'))
      if (names.length !== 1 || names[0] !== 'sessionId' ||
          req.headers.get('origin') !== origin || req.headers.get('host') !== new URL(origin).host ||
          !q || q.claimed || !u || q.slot.user !== u || slots.get(u) !== q.slot ||
          q.until <= now() || url.pathname !== '/' + matchMaker.processId + '/' + q.slot.id) {
        denied++
        return new Response(null, { status: 403 })
      }
      q.claimed = true
    }
  })
  transport.listen(0, '127.0.0.1')
  await once(http, 'listening')
  origin = 'http://127.0.0.1:' + http.address().port
  return {
    origin, red, blue, A,B,C,D,E, snapshot, denied: () => denied,
    count: id => snapshot(id).length,
    ready: (id, u) => snapshot(id).find(x => x.playerId === u.playerId)?.ready,
    reserved: u => Boolean(slots.get(u)?.grace && !slots.get(u).connected),
    advance(ms) { offset += ms; expire() },
    deadline: u => slots.get(u)?.grace,
    waiting: u => Boolean(slots.get(u)?.grace && !slots.get(u).socket),
    revoke(u) {
      sessions.delete(u.cookie)
      const s = slots.get(u)
      slots.delete(u)
      for (const cache of [tickets, seats]) {
        for (const [key, q] of cache) if (q.slot === s) cache.delete(key)
      }
      s?.socket?.leave(4001)
    },
    locked: async id => (await matchMaker.query({ roomId: id }))[0].locked,
    onlySeatIdInQuery: () => queryKeys.length > 0 && queryKeys.every(k => k.join() === 'sessionId'),
    async stop() {
      await matchMaker.gracefullyShutdown()
      const closed = once(http, 'close')
      transport.shutdown()
      await closed
    }
  }
}
