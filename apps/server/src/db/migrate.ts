import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {database} from './pool.ts'
const sql=readFileSync('apps/server/migrations/001.sql','utf8').replaceAll('\r\n','\n')
const digest=createHash('sha256').update(sql).digest('hex')
const pool=await database(true)
const c=await pool.connect()
try{
  await c.query('BEGIN')
  await c.query('SELECT pg_advisory_xact_lock(8101)')
  await c.query('CREATE TABLE IF NOT EXISTS hub_migrations (version int PRIMARY KEY, digest text NOT NULL)')
  const {rows:[existing]}=await c.query('SELECT digest FROM hub_migrations WHERE version=1')
  if(!existing){
    await c.query(sql)
    await c.query('INSERT INTO hub_migrations VALUES(1,$1)',[digest])
  }else if(existing.digest!==digest)throw new Error('Migration checksum mismatch')
  await c.query('COMMIT')
  console.log(existing?'001 already applied, verified':'001 applied')
}catch(e){await c.query('ROLLBACK');throw e}
finally{c.release();await pool.end()}
