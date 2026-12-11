import { expect, test } from 'vitest'
import { randomUUID } from 'node:crypto'
import { CharacterInput, command, Snapshot, presets, OwnerView } from '../src/index.ts'

test('v1 snapshot strips no fields silently and forbids owner metadata', () => {
  const base = { characterId: randomUUID(), schemaVersion: 1, revision: 1, assetCatalogVersion: 'catalog-1', appearance: presets[0], displayName: 'มะลิ' }
  expect(Snapshot.parse(base)).toEqual(base)
  expect(Snapshot.safeParse({...base,ownerAccountId:randomUUID()}).success).toBe(false)
  expect(Snapshot.safeParse({...base,revision:'1'}).success).toBe(false)
  expect(OwnerView.safeParse(base).success).toBe(false)
  for (const displayName of ['', 'x'.repeat(25), 'a\u202e']) {
    expect(CharacterInput.safeParse({displayName, appearance:presets[1]}).success).toBe(false)
  }
})
test('reject old, unknown and spoofed commands', () => {
  const body = {protocolVersion:1, requestId:randomUUID(), payload:{ready:true,revision:1}}
  expect(command('lobby.ready',body)).toEqual(body)
  expect(command('game.input',body)).toBeNull()
  expect(command('lobby.ready',{...body,protocolVersion:2})).toBeNull()
  expect(command('lobby.ready',{...body,payload:{...body.payload,playerId:randomUUID()}})).toBeNull()
})
