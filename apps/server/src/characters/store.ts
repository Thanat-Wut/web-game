import type {Pool} from 'pg'
import {randomUUID} from 'node:crypto'
import {Appearance,CharacterInput,OwnerView,Update,uuid} from '../../../../packages/contracts/src/index.ts'
import {fail} from '../http/errors.ts'
const fields=`character_id AS "characterId", schema_version AS "schemaVersion", revision,
  display_name AS "displayName", appearance, asset_catalog_version AS "assetCatalogVersion",
  created_at AS "createdAt", updated_at AS "updatedAt"`
function parse(row:Record<string,unknown>){
  return OwnerView.parse({...row,createdAt:(row.createdAt as Date).toISOString(),updatedAt:(row.updatedAt as Date).toISOString()})
}
export function characters(pool:Pool){
  async function get(owner:string,id?:string){
    if(id!==undefined&&!uuid.safeParse(id).success)fail(404,'NOT_FOUND')
    const {rows:[row]}=await pool.query('SELECT '+fields+' FROM characters WHERE owner_account_id=$1 AND ($2::uuid IS NULL OR character_id=$2)',[owner,id??null])
    if(!row&&id!==undefined)fail(404,'NOT_FOUND')
    return row?parse(row):null
  }
  async function save(owner:string,id:string|undefined,body:unknown){
    if(!Appearance.safeParse((body as {appearance?:unknown})?.appearance).success)fail(422,'INVALID_APPEARANCE')
    if(!id){
      const v=CharacterInput.parse(body)
      const {rows:[row]}=await pool.query(`INSERT INTO characters(character_id, owner_account_id,display_name,appearance)
        VALUES($1,$2,$3,$4) ON CONFLICT(owner_account_id) DO NOTHING RETURNING ${fields}`,
        [randomUUID(),owner,v.displayName,v.appearance])
      if(!row)fail(409,'CHARACTER_EXISTS')
      return parse(row)
    }
    if(!uuid.safeParse(id).success)fail(404,'NOT_FOUND')
    const v=Update.parse(body)
    const {rows:[row]}=await pool.query(`UPDATE characters SET display_name=$3,appearance=$4,revision=revision+1,updated_at=now()
        WHERE owner_account_id=$1 AND character_id=$2 AND revision=$5 RETURNING ${fields}`,[owner,id,v.displayName,v.appearance,v.expectedRevision])
    if(!row){await get(owner,id);fail(409,'REVISION_CONFLICT')}
    return parse(row)
  }
  return {get,save}
}
