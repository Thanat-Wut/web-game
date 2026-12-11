import { z } from 'zod'

export const uuid = z.uuidv4().refine(x => x === x.toLowerCase())
export const code = z.string().regex(/^[0-9A-HJKMNP-TV-Z]{10}$/)
const revision = z.int().positive()
const name = z.string().trim().normalize('NFC').refine(
  s => [...s].length >= 1 && [...s].length <= 24 && !/[\p{Cc}\p{Cs}\p{Bidi_Control}]/u.test(s)
)
export const Appearance = z.strictObject({
  bodyId: z.literal('body-basic'), skinColorId: z.literal('skin-amber'),
  hairId: z.literal('hair-short'), hairColorId: z.literal('hair-ink'), faceId: z.literal('face-smile'),
  outfit: z.strictObject({
    topId: z.enum(['top-teal','top-coral']), bottomId: z.literal('bottom-navy'), shoesId: z.literal('shoes-white')
  }),
  accessoryIds: z.tuple([])
})
export const presets = ['top-teal','top-coral'].map(topId => Appearance.parse({
  bodyId:'body-basic', skinColorId:'skin-amber', hairId:'hair-short', hairColorId:'hair-ink',
  faceId:'face-smile', outfit:{topId,bottomId:'bottom-navy',shoesId:'shoes-white'}, accessoryIds:[]
}))
export const CharacterInput = z.strictObject({displayName:name, appearance:Appearance})
export const Update = CharacterInput.extend({expectedRevision:revision})
export const Snapshot = CharacterInput.extend({
  characterId:uuid, revision, schemaVersion:z.literal(1), assetCatalogVersion:z.literal('catalog-1')
})
export const OwnerView = Snapshot.extend({createdAt:z.iso.datetime(),updatedAt:z.iso.datetime()})
export type Character = z.infer<typeof Snapshot>
export type Owner = z.infer<typeof OwnerView>
export const Game = z.strictObject({
  gameId:z.literal('bomb-tag'), title:z.literal('Bomb Tag'), version:z.string(),
  minPlayers:z.literal(2), maxPlayers:z.literal(8), lobbyEnabled:z.literal(true), playable:z.literal(false),reason:z.string()
})
export const createRoom = z.strictObject({gameId:z.string().max(64),characterId:uuid})
export const joinRoom = z.strictObject({code,characterId:uuid})
export const grant = z.strictObject({protocolVersion:z.literal(1),admissionGrant:z.string().regex(/^[a-f0-9]{64}$/)})
export const Admission = z.strictObject({
  roomId:uuid,code:code.optional(),admissionGrant:grant.shape.admissionGrant,expiresAt:z.iso.datetime()
})
const envelope = z.strictObject({protocolVersion:z.literal(1), requestId:uuid})
const empty = envelope.extend({payload:z.strictObject({})})
const ready = envelope.extend({payload:z.strictObject({ready:z.boolean(),revision})})
const start = envelope.extend({payload:z.strictObject({roomRevision:revision})})
export function command(kind: string, value: unknown) {
  const schema = kind === 'lobby.ready' ? ready : kind === 'lobby.start' ? start :
    kind === 'session.sync' || kind === 'room.leave' ? empty : null
  return schema?.safeParse(value).data ?? null
}
export const Lobby = z.strictObject({
  phase:z.literal('OPEN'), gameId:z.literal('bomb-tag'), hostPlayerId:uuid.nullable(),
  canStart:z.literal(false),
  members:z.array(z.strictObject({playerId:uuid,character:Snapshot,connected:z.literal(true),
    ready:z.boolean(),loaded:z.literal(false)})).max(8)
})
export const SessionState = z.strictObject({selfPlayerId:uuid, lobby:Lobby,code:code.optional(),
  prepare:z.null(),game:z.null(),result:z.null(),returnInMs:z.null()})
export type LobbyState = z.infer<typeof Lobby>
export const eventHeader = z.strictObject({protocolVersion:z.literal(1),roomId:uuid,roomRevision:revision})
export const lobbyEvent = eventHeader.extend({payload:Lobby})
export const sessionEvent = eventHeader.extend({payload:SessionState})
export const closedEvent = eventHeader.extend({payload:z.strictObject({reason:z.enum(['EMPTY','SHUTDOWN'])})})
export const Login = z.strictObject({csrfToken:z.string().regex(/^[a-f0-9]{64}$/)})
export const SessionView = Login.extend({authenticated:z.literal(true),activeRoomId:uuid.nullable()})
export const HttpErrorView = z.strictObject({code:z.string(),requestId:uuid})
export const Characters = z.strictObject({items:OwnerView.array().max(1)})
export const Games = z.strictObject({items:Game.array()})
export const ackEvent = eventHeader.extend({requestId:uuid,payload:z.strictObject({accepted:z.literal(true)})})
export const errorEvent = eventHeader.extend({requestId:uuid.optional(),payload:z.strictObject({code:z.string(),retryAfterMs:z.int().optional()})})
