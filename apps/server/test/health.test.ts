import { expect, test } from 'vitest'
import { health } from '../src/http/health.ts'
import { browserBoundary } from '../../web/boundary.ts'
test('health has no private fields', () => {
  expect(health()).toEqual({ok:true})
})
test('reject server-only imports during web build', () => {
  for (const path of ['pg', 'node:fs', '../server/src/db/pool.ts','@colyseus/core']) {
    expect(() => browserBoundary(path)).toThrow()
  }
  expect(() => browserBoundary('@colyseus/sdk')).not.toThrow()
})
