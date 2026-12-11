import pg from 'pg'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {z} from 'zod'

const hex=z.string().regex(/^[a-f0-9]{64}$/)
export function localConfig(){
  if (process.env.APP_MODE !== 'test' || process.env.NODE_ENV === 'production' ||
    process.env.DATABASE_URL || process.env.TEST_DATABASE_URL || process.env.PGHOSTADDR)
    throw new Error('Only the isolated test cluster is permitted')
  return z.strictObject({admin:hex,app:hex,session:hex}).parse(JSON.parse(readFileSync('.local/test-db/identity.json','utf8')))
}
export async function database(migrate=false){
  const cfg=localConfig()
  const user=migrate?'hub_admin':'hub_app'
  const pool=new pg.Pool({host:'127.0.0.1',port:55432, database:'game_hub_test',user,
    password:migrate?cfg.admin:cfg.app,ssl:false,connectionTimeoutMillis:3000,statement_timeout:4000})
  pool.on('error',()=>console.error('DB_CONNECTION_LOST'))
  try {
    const {rows:[row]}=await pool.query(`SELECT current_database() AS db, current_user AS role,
      host(inet_server_addr()) AS address, inet_server_port() AS port, current_setting('listen_addresses') AS bind`)
    if (row.db!=='game_hub_test'||row.role!==user||row.address!=='127.0.0.1'||row.port!==55432||row.bind!=='127.0.0.1')
      throw new Error('Wrong test target')
    if(migrate){
      const {rows:[cluster]}=await pool.query('SHOW data_directory')
      if(resolve(cluster.data_directory)!==resolve('.local/test-db/cluster'))throw new Error('Wrong cluster')
    }else await pool.query('SELECT character_id FROM characters LIMIT 0')
    return pool
  } catch(e){await pool.end();throw e}
}
