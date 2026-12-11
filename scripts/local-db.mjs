import { randomBytes } from 'node:crypto'
import process from 'node:process'
import console from 'node:console'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve, join } from 'node:path'
import { createServer } from 'node:net'
import { once } from 'node:events'
import pg from 'pg'

// Creates only this project's disposable, loopback-only cluster. Never reads a production URL.
const dir = resolve('.local/test-db')
const data = join(dir, 'cluster')
const bin = resolve(process.env.HUB_PG_BIN || '.local/rr/pgsql/bin')
const port = 55432
const host = '127.0.0.1'
const db = 'game_hub_test'
const run = (tool, args) => execFileSync(join(bin, tool + (process.platform === 'win32' ? '.exe' : '')), args,
  { windowsHide: true, stdio: 'inherit', timeout: 60000 })
mkdirSync(dir, { recursive: true, mode: 0o700 })
const pidfile = join(data, 'postmaster.pid')
const config = join(dir, 'identity.json')
const pwfile = join(dir, 'admin.secret')
const secret = () => randomBytes(32).toString('hex')
if (process.argv[2] === 'stop') {
  if (existsSync(pidfile)) run('pg_ctl', ['-D',data,'-w','stop','-m','fast'])
  process.exit(0)
}
if (!existsSync(config)) {
  if (existsSync(data)) throw new Error('Missing identity for existing test cluster')
  writeFileSync(config, JSON.stringify({admin:secret(),app:secret(),session:secret()}), {flag:'wx',mode:0o600})
}
const keys = JSON.parse(readFileSync(config,'utf8'))
if (!Object.values(keys).every(s => /^[0-9a-f]{64}$/.test(s))) throw new Error('Invalid local identity')
if (!existsSync(join(data,'PG_VERSION'))) {
  writeFileSync(pwfile,keys.admin,{mode:0o600})
  run('initdb',['-D',data,'-U','hub_admin','-A','scram-sha-256','--pwfile',pwfile,'-E','UTF8','--locale=C'])
}
if (!existsSync(pidfile)) {
  const probe = createServer()
  probe.listen(port,host)
  await once(probe,'listening')
  await new Promise(resolve => probe.close(resolve))
  run('pg_ctl',['-D',data,'-l',join(dir,'database.log'),'-o','-h 127.0.0.1 -p 55432','-w','start'])
}
const client = new pg.Client({ host,port,database:'postgres',user:'hub_admin',password:keys.admin,ssl:false })
await client.connect()
try {
  const { rows:[info] } = await client.query("SELECT current_setting('data_directory') AS dir, current_setting('listen_addresses') AS bind")
  if (resolve(info.dir) !== data || info.bind !== host) throw new Error('Refusing unknown database cluster')
  if (!(await client.query("SELECT 1 FROM pg_roles WHERE rolname='hub_app'")).rowCount) {
    await client.query("CREATE ROLE hub_app LOGIN PASSWORD '" + keys.app + "' NOSUPERUSER NOCREATEDB NOCREATEROLE")
  }
  if (!(await client.query("SELECT 1 FROM pg_database WHERE datname='game_hub_test'")).rowCount)
    await client.query('CREATE DATABASE game_hub_test')
  console.log(db + ' ready on loopback port ' + port)
} finally { await client.end() }
