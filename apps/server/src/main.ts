import { createServer } from 'node:http'
import { health } from './http/health.ts'
createServer((req,res) => {
  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(health()))
  } else res.writeHead(404).end()
}).listen(3100,'127.0.0.1')
