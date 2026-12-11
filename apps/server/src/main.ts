import {boot} from './server.ts'
const server=await boot(3100)
console.log('Multiplayer Game Hub',server.origin)
for(const signal of ['SIGINT','SIGTERM'] as const)process.once(signal,()=>void server.close())
