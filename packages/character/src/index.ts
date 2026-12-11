import { Snapshot, type Owner } from '../../contracts/src/index.ts'
export function project(owner:Owner){
  const {characterId,schemaVersion,revision,assetCatalogVersion,displayName,appearance}=owner
  return Snapshot.parse({characterId,schemaVersion,revision,assetCatalogVersion,displayName,appearance})
}
