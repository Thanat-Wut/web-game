import {readFileSync,readdirSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import console from 'node:console'

const folder='apps/web/dist/assets/'
const files=readdirSync(folder).filter(file=>/\.(js|css)$/.test(file))
assert.ok(files.some(file=>file.endsWith('.js')))
const bundle=['apps/web/dist/index.html',...files.map(file=>folder+file)].map(path=>readFileSync(path,'utf8')).join('\n')
assert.ok(!/hub_admin|hub_app|hub_sid|hub_dev|game_hub_test|pg-protocol|DATABASE_URL|PGPASSWORD|postgres(?:ql)?:\/\/|@colyseus\/(core|ws-transport)|identity\.json/i.test(bundle),'Server marker in web bundle')
const secrets='.local/test-db/identity.json'
if(existsSync(secrets)){
  for(const value of Object.values(JSON.parse(readFileSync(secrets,'utf8')))){
    assert.ok(!bundle.includes(value),'Local credential appeared in the web bundle')
  }
}
console.log('Web boundary verified across HTML and '+files.length+' assets')
